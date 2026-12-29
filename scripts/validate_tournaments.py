"""Validate a full Tournaments export. Only --write replaces the public snapshot."""
import argparse
import csv
import hashlib
import io
import json
import os
import re
import subprocess
import sys
import tempfile
from collections import Counter, defaultdict
from datetime import date, datetime, timedelta, timezone
from decimal import Decimal
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
SNAPSHOT = ROOT / "data/tournaments.json"
SOURCE = "https://docs.google.com/spreadsheets/d/1fBi6Mxz0pY8IFCP9hhLWB_R_i9J7obMEA5YoA6PkpDg/export?format=csv&gid=407357464"
LIVE = "https://mytournamentpb.com/data/tournaments.json"
MYT = timezone(timedelta(hours=8))
FIELDS = (
    "Status|ID|Tournament Name|Organizer|Title Sponsor|Start Date|End Date|Reg Deadline|"
    "State|Venue|Entry Fee (RM) per team|Prize Pool (RM)|Cash Prize (RM)|Merch Value (RM)|"
    "Prize Pool Note|Skill Level|Event Type|Age Group|Pick Priority|Editorial Angle|Format Note|"
    "Player Note|Source Platform|Registration URL|Date Added|Last Checked|Notes"
).split("|")
PUBLIC = ("ID", "Status", "Tournament Name", "Organizer", "Venue", "State", "Skill Level",
          "Age Group", "Event Type", "Source Platform", "Registration URL")
PRIZES = dict(zip(("total", "cash", "noncash"), FIELDS[11:14]))
HOSTS = {"sportssync.asia": "Sportssync", "baseline.my": "Baseline", "my.baseline.live": "Baseline",
         "swp.solemas.com": "Sports We Play", "ppatour-asia.com": "PPA Tour Asia", "reclub.co": "Reclub"}
NUMBER = r"(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d{1,2})?"
CURRENCY = r"(?:USD\$?|US\$|MYR|RM|SGD|S\$|THB)"
CODES = {"US$": "USD", "USD$": "USD", "S$": "SGD", "RM": "MYR"}
DEADLINE_LABELS = {"closed": "Closed", "once full": "Once full", "tbc": "TBC"}
VALID_ID = re.compile(r"MTPB-\d{4,}")


def download(url):
    return subprocess.check_output(["curl", "-fsSL", "--max-time", "45", "--retry", "2", url])


def read_rows(data):
    rows = csv.reader(io.StringIO(data.decode("utf-8-sig")), strict=True)
    headers = next(rows, [])
    if headers and headers[0].startswith("MyTournament.PB"):
        headers = next(rows, [])
    if headers[:len(FIELDS)] != FIELDS or len(headers) != len(set(headers)):
        raise ValueError("Unexpected Tournaments header")
    records = {}
    for cells in rows:
        if not any(cells):
            continue
        if len(cells) != len(headers):
            raise ValueError("Invalid row width")
        row = dict(zip(headers, (v.strip() for v in cells)))
        key = row["ID"]
        if not VALID_ID.fullmatch(key) or key in records:
            raise ValueError("Missing, invalid or duplicate ID")
        if row["Status"] not in ("Verified", "Published", "", "Draft", "Unverified"):
            raise ValueError("Unexpected publication status")
        records[key] = row
    if not records:
        raise ValueError("Empty export")
    return records


def observations():
    latest = {}
    with (ROOT / "data/observations.csv").open(encoding="utf-8") as source:
        for item in csv.DictReader(source):
            key = item["ID"]
            date.fromisoformat(item["checked"])
            if key in latest and item["checked"] <= latest[key]["checked"]:
                raise ValueError("Append observations in date order")
            latest[key] = item
    return latest


def as_date(value):
    for pattern in ("%d-%b-%Y", "%Y-%m-%d"):
        try:
            return datetime.strptime(value, pattern).date()
        except ValueError:
            pass
    return None


def currency(value):
    match = re.match(CURRENCY, value.upper())
    if match:
        return CODES.get(match[0], match[0])
    return None


def money(value):
    match = re.fullmatch(rf"(?:{CURRENCY})?\s*({NUMBER})", value, re.I)
    return Decimal(match[1].replace(",", "")) if match else None


def fee_data(raw, evidence, flag):
    unit = "unknown"
    tiers = []
    deposit = None
    code = currency(raw) or "MYR"
    match = re.fullmatch(
        rf"(?:{CURRENCY})?\s*({NUMBER})(?:\s*[-–]\s*(?:{CURRENCY})?({NUMBER}))?"
        r"\s*(?:/|per\s+)(team|pair|player|pax)(?: \((\d+) players\))?", raw, re.I)
    if match:
        unit = match[3].lower().replace("pax", "player")
        low, high = money(match[1]), money(match[2] or match[1])
        if low > high:
            flag("F02", "Reversed fee range")
            low = high = None
    elif deposit_match := re.fullmatch(r"Free \(RM([\d,]+) deposit\)", raw, re.I):
        low = high = Decimal(0)
        deposit = float(money(deposit_match[1]))
        if not evidence:
            flag("F04", "Confirm refund terms")
    else:
        low = high = None
        if not raw or raw.upper().startswith("TBC"):
            flag("F01", "Fee unavailable")
        elif re.search(r"deposit|buy |donation", raw, re.I):
            flag("F04", "Check non-entry costs")
        elif not evidence:
            flag("F02" if len(re.findall(NUMBER, raw)) > 1 else "F01", "Check fee unit or tiers")
    fee_conflict = False
    if evidence:
        for value in evidence.split("|"):
            amount, basis, *label = value.split("/")
            if label == ["deposit"]:
                deposit = float(amount)
                continue
            tiers.append({"amount": float(amount), "unit": basis, "tier": label[0] if label else "listed"})
        units = {item["unit"] for item in tiers}
        prices = [Decimal(str(item["amount"])) for item in tiers]
        if (low, high) != (min(prices), max(prices)) or (unit == "player" and units != {"player"}):
            fee_conflict = True
            flag("F02", "Source fee or tiers differ", raw, evidence)
        if len(units) > 1:
            unit, low, high = "mixed", None, None
        else:
            unit = units.pop()
            low, high = min(prices), max(prices)
    if len({CODES.get(c, c) for c in re.findall(CURRENCY, raw.upper())}) > 1:
        fee_conflict = True
        flag("F03", "Mixed fee currencies")
        low = high = None
    status = "conflicting" if fee_conflict else "known" if tiers or low is not None else "unknown"
    result = {"currency": code, "status": status, "unit": unit, "min": float(low) if low is not None else None,
              "max": float(high) if high is not None else None, "tiers": tiers, "deposit": deposit}
    if match and match[4] and unit == "team" and low is not None and low == high and int(match[4]) > 0:
        result["per_player_equivalent"] = round(float(low / int(match[4])), 2)
    return result


def economics(row, obs, flag):
    raw = {k: row[field] for k, field in PRIZES.items()}
    values = {k: money(v) for k, v in raw.items()}
    code = row.get("Prize Currency", "").upper() or currency(raw["total"]) or "MYR"
    result = {"currency": code, "basis": obs.get("basis", "unknown"),
              "rewards": obs.get("rewards") or row.get("Reward Type", "")}
    if code not in ("MYR", "USD", "SGD", "THB") or any(currency(v) not in (None, code) for v in raw.values()):
        flag("F03", "Prize currency conflict")
    for key, amount in values.items():
        claim = obs.get(key, "")
        status = "known" if amount is not None and amount > 0 else "unknown"
        if raw[key] and amount is None and raw[key].upper() not in ("TBC", "TBD", "N/A"):
            flag("P04", "Invalid " + key, raw[key])
            status = "conflicting"
        if claim == "unvalued" and amount in (None, 0):
            status = "unvalued"
        elif claim and ("|" in claim or claim == "conflicting" or money(claim) != amount):
            flag("P04", "Check " + key, raw[key], claim)
            status = "conflicting" if amount is not None or "|" in claim or claim == "conflicting" else "unknown"
        elif amount == 0 and claim == "0":
            status = "confirmed_zero"
        if amount == 0 and status == "unknown":
            flag("P03", "Unconfirmed zero for " + key, raw[key])
        result[key] = {"amount": float(amount) if status in ("known", "confirmed_zero") else None,
                       "status": status}
    total, cash, other = values.values()
    if total is not None and any(v is not None and v > total for v in (cash, other)):
        flag("P02", "Component exceeds headline")
    if None not in (total, cash, other) and abs(total - cash - other) > Decimal("0.01"):
        flag("P01", "Headline differs from components", str(total), "Components sum to " + str(cash + other))
    if total == 0 and row["Prize Pool Note"] and result["total"]["status"] != "confirmed_zero":
        flag("P03", "Zero headline needs scope review")
    if obs.get("condition"):
        flag("P04", obs["condition"])
    if result["basis"] in ("conditional", "maximum") or re.search(
            r"pro.?rat|under.fill|scales|based on|up to|dynamic|subject to|minimum|tiered", row["Prize Pool Note"], re.I):
        flag("P05", "Participation-dependent prize")
        if result["basis"] == "unknown":
            result["basis"] = "conditional"
    result["fee"] = fee_data(row[FIELDS[10]], obs.get("fee", ""), flag)
    if result["fee"]["currency"] != code and row[FIELDS[10]]:
        flag("F03", "Check distinct fee and prize currencies")
    return result


def source_key(row):
    link = urlsplit(row["Registration URL"])
    host = (link.hostname or "").removeprefix("www.")
    path = link.path.rstrip("/")
    if (link.scheme != "https" or link.netloc != link.hostname or link.query or link.fragment
            or not path or host not in HOSTS or HOSTS[host] != row["Source Platform"]):
        return ""
    if host == "sportssync.asia" and not re.fullmatch(r"/(?:tournament|player/register_tournament_simplified)/\d+", path):
        return ""
    return row["Source Platform"] + "/" + path.split("/")[-1]


def duplicates(rows, evidence):
    sources = defaultdict(list)
    editions = defaultdict(list)
    for key, row in rows.items():
        source = source_key(row)
        if source:
            sources[source].append(key)
        edition = row.get("Edition ID") or evidence.get(key, {}).get("edition")
        if edition:
            if not VALID_ID.fullmatch(edition):
                raise ValueError("Invalid edition ID")
            editions[edition].append(key)
    issues = defaultdict(list)
    for groups, rule in [(sources, "E01"), (editions, "E02")]:
        for group in groups.values():
            if len(group) > 1:
                for key in group:
                    issues[key].append((rule, "Related listings " + ", ".join(group)))
    candidates = defaultdict(list)
    for key, row in rows.items():
        start, end = as_date(row["Start Date"]), as_date(row["End Date"])
        if not start or not end:
            continue
        venue = re.sub(r"\W", "", row["Venue"].casefold().split(",")[0])
        words = set(re.findall(r"\w+", row["Tournament Name"].casefold()))
        for other, first, last, tokens, org in candidates[venue]:
            if start > last or first > end:
                continue
            similar = len(words & tokens) / max(1, len(words | tokens)) >= 0.6
            if similar or (org and org == row["Organizer"]):
                for current, partner in [(key, other), (other, key)]:
                    if not any(rule == "E02" for rule, _ in issues[current]):
                        issues[current].append(("E02", "Check edition with " + partner))
        candidates[venue].append((key, start, end, words, row["Organizer"]))
    return issues


def validate(rows, evidence, today):
    issues = []
    records = []
    related = duplicates(rows, evidence)
    for key, row in sorted(rows.items()):
        codes = set()
        obs = evidence.get(key, {})
        listing = source_key(row)
        checked = as_date(row["Last Checked"])

        def flag(rule, reason, current="", observed=""):
            codes.add(rule)
            issues.append({"ID": key, "rule": rule, "severity": "warning" if rule in ("P05", "T03") else "review",
                           "reason": reason, "sheet": current, "observed": observed,
                           "sheet_checked": row["Last Checked"], "source_checked": obs.get("checked", ""),
                           "source": row["Registration URL"]})

        if obs and checked and checked > as_date(obs["checked"]):
            obs = {}
        if obs and (listing != "Sportssync/" + obs["listing"] or as_date(obs["checked"]) > today):
            obs = {}
            flag("S01", "Source identity changed")
        if not listing or not checked or checked > today or re.search(r"\bunverified\b", row["Notes"], re.I):
            flag("S01", "Missing or inconsistent source evidence")
        if "register_tournament_simplified" in row["Registration URL"]:
            flag("S01", "Registration form instead of info page")
        for rule, reason in related[key]:
            flag(rule, reason)
        dates = {}
        for field in ("Start Date", "End Date", "Reg Deadline", "Date Added", "Last Checked"):
            value = row[field]
            parsed = as_date(value)
            dates[field] = parsed
            if not parsed and not (field == "Reg Deadline" and value.lower() in DEADLINE_LABELS):
                flag("T01", "Missing or invalid " + field, value)
        start, end, deadline = dates["Start Date"], dates["End Date"], dates["Reg Deadline"]
        if start and end:
            if end < start:
                flag("T01", "End before start")
            if (end - start).days > 4:
                flag("T03", "Verify multi-day span")
            if deadline and deadline > start:
                flag("T02", "Deadline after start")
            if end >= today:
                latest = max(filter(None, (checked, as_date(obs.get("checked", "")))), default=date.min)
                age = (today - latest).days
                if age >= 14:
                    flag("S02", "Upcoming record at least 14 days old")
                if (start - today).days <= 7 and age >= 2:
                    flag("S03", "Imminent event needs a fresh check")
        for field, label in [("Start Date", "start"), ("Reg Deadline", "deadline")]:
            claim = obs.get(label)
            if claim and claim != str(dates[field]):
                flag("T04", "Check " + field, row[field], claim)
        stats = economics(row, obs, flag)
        if row["Status"] not in ("Verified", "Published"):
            continue
        if not row["Tournament Name"] or not start or not end or end < start:
            flag("D01", "Invalid published identity or date range")
            continue
        public = {field: row[field] for field in PUBLIC}
        if not listing:
            public["Registration URL"] = ""
        for field, parsed in dates.items():
            public[field] = parsed.isoformat() if parsed else ""
        if not deadline:
            public["Reg Deadline"] = DEADLINE_LABELS.get(row["Reg Deadline"].lower(), "")
        public["Entry Fee (RM)"] = row[FIELDS[10]]
        public["Prize Pool (RM)"] = row[FIELDS[11]]
        public["edition_id"] = row.get("Edition ID") or obs.get("edition") or key
        public["source_listing_id"] = listing
        public["economics"] = stats
        public["source_verified"] = obs.get("checked") or public["Last Checked"]
        public["date_conflict"] = "T04" in codes or "T02" in codes
        # A comparable split requires evidence of both components at the same scope.
        eligible = []
        if not codes.intersection({"E01", "E02", "S01", "F03", "T01", "T04", "P01", "P02", "P04"}):
            if stats["currency"] == "MYR" and stats["total"]["amount"] is not None:
                eligible.append("advertised_myr")
                if obs and stats["total"]["amount"] and all(stats[k]["amount"] is not None for k in PRIZES):
                    eligible.append("cash_share")
                    stats["cash_share_pct"] = round(100 * stats["cash"]["amount"] / stats["total"]["amount"], 2)
        if not codes.intersection({"F01", "F02", "F03", "F04", "E01", "S01"}) and stats["fee"]["min"] is not None:
            eligible.append("fee_" + stats["fee"]["unit"])
        stats["eligible_metrics"] = eligible
        records.append(public)
    return {"count": len(records), "records": records}, issues


def encode(snapshot):
    return (json.dumps(snapshot, ensure_ascii=False, indent=2, allow_nan=False) + "\n").encode()


def reconcile(rows, snapshot, previous=None):
    actual = {r["ID"]: r for r in snapshot["records"]}
    expected = {key for key, row in rows.items() if row["Status"] in ("Published", "Verified")}
    if not expected or set(actual) != expected or len(actual) != len(snapshot["records"]) or len(actual) != snapshot["count"]:
        raise ValueError("ID or count mismatch")
    if previous:
        for old in previous["records"]:
            if old["ID"] not in expected:
                raise ValueError("Previously published IDs disappeared")
            for field in ("Prize Pool (RM)", "Entry Fee (RM)", "Last Checked", "Date Added", "Registration URL"):
                if old[field] and not actual[old["ID"]][field]:
                    raise ValueError("Previously populated public field disappeared")
    for key, record in actual.items():
        row = rows[key]
        if record["Prize Pool (RM)"] != row[FIELDS[11]] or record["Entry Fee (RM)"] != row[FIELDS[10]]:
            raise ValueError("Lost a source headline or fee")
        for label, field in PRIZES.items():
            value = money(row[field])
            result = record["economics"][label]
            if value is not None and value > 0 and result["status"] != "conflicting":
                if result["amount"] is None or Decimal(str(result["amount"])) != value:
                    raise ValueError("Monetary value lost")
        for field in ("Start Date", "End Date", "Date Added", "Last Checked", "Reg Deadline"):
            parsed = as_date(row[field])
            if parsed and record[field] != parsed.isoformat():
                raise ValueError("Date lost")


def atomic_write(path, data):
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as temp:
        temp.write(data)
    try:
        os.replace(temp.name, path)
    finally:
        Path(temp.name).unlink(missing_ok=True)


def report_csv(path, entries):
    buffer = io.StringIO()
    writer = csv.writer(buffer)
    writer.writerow(["ID", "rule", "severity", "reason", "sheet", "observed", "sheet_checked", "source_checked", "source"])
    for entry in entries:
        writer.writerow("'" + v if v.lstrip().startswith(("=", "+", "-", "@")) else v for v in entry.values())
    atomic_write(path, buffer.getvalue().encode("utf-8-sig"))


def matches_sheet(rows, item):
    row = rows.get(item["ID"])
    if not row or "|" in item["observed"]:
        return False
    label = item["reason"].removeprefix("Check ")
    if label in PRIZES:
        current = money(row[PRIZES[label]])
        return current is not None and current == money(item["observed"])
    if label in ("Start Date", "Reg Deadline"):
        return str(as_date(row[label])) == item["observed"]
    return False


def run(args, metrics):
    if args.deployed:
        if json.loads(download(LIVE)) != json.loads(SNAPSHOT.read_bytes()):
            raise ValueError("Deployed snapshot differs")
        return
    data = args.csv.read_bytes() if args.csv else download(SOURCE)
    rows = read_rows(data)
    if args.candidates:
        additions = read_rows(args.candidates.read_bytes())
        if additions.keys() & rows.keys():
            raise ValueError("Candidate ID already exists")
        rows.update(additions)
    evidence = observations()
    today = datetime.now(MYT).date()
    metrics.update(processed=len(rows), source_sha256=hashlib.sha256(data).hexdigest())
    snapshot, issues = validate(rows, evidence, today)
    proposals = [issue for issue in issues if issue["observed"] and issue["rule"] != "P01"]
    reviews = {i["ID"] for i in issues if i["severity"] == "review"}
    metrics.update(published_candidates=snapshot["count"], review_records=len(reviews),
                   findings=len(issues), rules=dict(Counter(i["rule"] for i in issues)),
                   proposed_changes=len(proposals), source_observations=len(evidence.keys() & rows.keys()))
    if args.reports:
        def priority(issue):
            row = rows[issue["ID"]]
            past = (as_date(row["End Date"]) or date.min) < today
            return issue["severity"] != "review", past, as_date(row["Start Date"]) or date.min, issue["ID"]

        issues.sort(key=priority)
        report_csv(args.reports / "exceptions.csv", issues)
        # Track proposals that subsequently match the Sheet, without counting repeated runs.
        history = args.reports / "corrections.csv"
        if history.exists() and not args.candidates:
            with history.open(encoding="utf-8-sig") as source:
                previous = list(csv.DictReader(source))
            metrics["matched_corrections"] = sum(matches_sheet(rows, item) for item in previous)
        report_csv(args.reports / "corrections.csv", proposals)
        archive = args.reports / (metrics["source_sha256"] + ".csv")
        if not archive.exists():
            atomic_write(archive, data)
    previous = json.loads(SNAPSHOT.read_bytes()) if SNAPSHOT.exists() else None
    payload = encode(snapshot)
    reconcile(rows, json.loads(payload), previous)
    if previous:
        prior = {r["ID"]: r for r in previous["records"]}
        metrics["changed_records"] = sum(r["ID"] in prior and prior[r["ID"]] != r for r in snapshot["records"])
    if args.check and snapshot != previous:
        raise ValueError("Sheet projection differs from snapshot")
    if args.write:
        atomic_write(SNAPSHOT, payload)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--csv", type=Path, help="Offline full export instead of live read")
    parser.add_argument("--reports", type=Path, help="Private directory outside the checkout")
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--check", action="store_true")
    mode.add_argument("--write", action="store_true")
    mode.add_argument("--deployed", action="store_true")
    mode.add_argument("--candidates", type=Path)
    args = parser.parse_args()
    if args.reports:
        args.reports = args.reports.resolve()
        if args.reports == ROOT or ROOT in args.reports.parents:
            parser.error("Keep private reports outside the checkout")
        if args.candidates:
            args.reports = args.reports / "candidates"
        args.reports.mkdir(mode=0o700, parents=True, exist_ok=True)
    metrics = {"time": datetime.now(MYT).isoformat(), "success": False}
    try:
        run(args, metrics)
        metrics["success"] = True
    except (ValueError, OSError, csv.Error, subprocess.CalledProcessError, KeyError) as error:
        metrics["failure"] = type(error).__name__
        if args.reports:
            print(error, file=sys.stderr)
    finally:
        print(json.dumps(metrics))
        if args.reports:
            with (args.reports / "run-history.jsonl").open("a") as log:
                log.write(json.dumps(metrics) + "\n")
    return 0 if metrics["success"] else 1


if __name__ == "__main__":
    sys.exit(main())
