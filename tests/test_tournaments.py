import contextlib
import csv
import io
import json
import tempfile
import unittest
from datetime import date
from pathlib import Path
from unittest.mock import patch

from scripts import validate_tournaments as v

TODAY = date(2026, 12, 11)


def example(**fields):
    row = dict.fromkeys(v.FIELDS, "")
    row.update({"Status": "Verified", "ID": "MTPB-0900", "Tournament Name": "Practice Cup",
                "Start Date": "12-Dec-2026", "End Date": "13-Dec-2026", "Reg Deadline": "11-Dec-2026",
                "Source Platform": "Sportssync", "Registration URL": "https://sportssync.asia/tournament/900",
                "Date Added": "1-Dec-2026", "Last Checked": "10-Dec-2026", "Venue": "Test Court",
                v.FIELDS[10]: "RM200/team", v.FIELDS[11]: "1,000", v.FIELDS[12]: "800",
                v.FIELDS[13]: "200", "Notes": "private example"})
    row.update(fields)
    return row


def export(*rows):
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(["MyTournament.PB"])
    writer.writerow(v.FIELDS)
    for row in rows:
        writer.writerow([row[k] for k in v.FIELDS])
    return buf.getvalue().encode()


def check(row, evidence=None):
    rows = {row["ID"]: row}
    snap, issues = v.validate(rows, evidence or {}, TODAY)
    return snap["records"][0], {i["rule"] for i in issues}


class Quality(unittest.TestCase):
    def test_full_csv_and_private_fields(self):
        row = example(**{"Tournament Name": 'A, "Cup"\n2026'})
        rows = v.read_rows(export(row, example(ID="MTPB-0901", Status="Draft")))
        snap, _ = v.validate(rows, {}, TODAY)
        v.reconcile(rows, snap)
        self.assertEqual(snap["count"], 1)
        self.assertNotIn(b"private example", v.encode(snap))
        self.assertEqual(snap["records"][0]["Tournament Name"], row["Tournament Name"])

    def test_no_silent_loss(self):
        rows = v.read_rows(export(example()))
        snap, _ = v.validate(rows, {}, TODAY)
        for field in ("Prize Pool (RM)", "Date Added", "Last Checked", "Entry Fee (RM)"):
            record = dict(snap["records"][0])
            record[field] = ""
            with self.assertRaises(ValueError):
                v.reconcile(rows, {"count": 1, "records": [record]})
        with self.assertRaises(ValueError):
            v.reconcile(rows, snap, {"records": [{"ID": "MTPB-0999"}]})

    def test_protect_snapshot(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "snapshot.json"
            source = Path(folder) / "source.csv"
            with contextlib.redirect_stdout(io.StringIO()), patch.object(v, "SNAPSHOT", path), patch("sys.argv", ["validate", "--csv", str(source), "--write"]):
                source.write_bytes(export(example()))
                self.assertEqual(v.main(), 0)
                original = path.read_bytes()
                for bad in (b"", b"<html>", export(example(), example()), export(example(**{"End Date":"1-Dec-2026"}))):
                    source.write_bytes(bad)
                    self.assertEqual(v.main(), 1)
                    self.assertEqual(path.read_bytes(), original)

    def test_edition_and_duplicate(self):
        rows = v.read_rows(export(example(), example(ID="MTPB-0901")))
        _, errors = v.validate(rows, {}, TODAY)
        self.assertEqual({e["rule"] for e in errors}, {"E01", "E02"})

    def test_deadline_labels_survive_export(self):
        for raw, expected in [("TBC", "TBC"), ("closed", "Closed"), ("Once full", "Once full")]:
            with self.subTest(raw=raw):
                row, flags = check(example(**{"Reg Deadline": raw}))
                self.assertEqual(row["Reg Deadline"], expected)
                self.assertNotIn("T01", flags)
        row, flags = check(example(**{"Reg Deadline": "32-Dec-2026"}))
        self.assertEqual(row["Reg Deadline"], "")
        self.assertIn("T01", flags)

    def test_invalid_and_stale(self):
        for field, value, code in [("Start Date", "31-Feb-2026", "T01"),
                                   ("Reg Deadline", "13-Dec-2026", "T02"),
                                   ("Last Checked", "1-Nov-2026", "S02"),
                                   ("Last Checked", "8-Dec-2026", "S03"),
                                   ("Registration URL", "javascript:alert(1)", "S01")]:
            row = example(**{field: value})
            row["Status"] = "Draft"
            _, issues = v.validate({row["ID"]: row, "MTPB-0901": example(ID="MTPB-0901")}, {}, TODAY)
            self.assertIn(code, {i["rule"] for i in issues})

    def test_money_and_scope(self):
        record, flags = check(example())
        self.assertFalse(flags)
        self.assertEqual(record["economics"]["total"]["amount"], 1000)
        for value, state in [("", "unknown"), ("0", "unknown"), ("-10", "conflicting")]:
            record, flags = check(example(**{v.FIELDS[13]:value}))
            self.assertEqual(record["economics"]["noncash"]["status"], state)
        self.assertIn("P01", check(example(**{v.FIELDS[12]:"900"}))[1])
        self.assertIn("P02", check(example(**{v.FIELDS[12]:"1,200"}))[1])
        record, _ = check(example(**{v.FIELDS[11]:"US$50,000", v.FIELDS[12]:"", v.FIELDS[13]:""}))
        self.assertNotIn("advertised_myr", record["economics"]["eligible_metrics"])
        self.assertIn("F03", check(example(**{v.FIELDS[10]:"RM100–USD200/team"}))[1])

    def test_pilot(self):
        observations = v.observations()
        self.assertGreaterEqual(len(observations), 20)
        def pilot(number, amounts, fee):
            key = "MTPB-" + number
            item = observations[key]
            row = example(ID=key, **dict(zip(v.FIELDS[10:14], [fee] + amounts)))
            row["Registration URL"] = "https://sportssync.asia/tournament/" + item["listing"]
            row["Start Date"] = row["End Date"] = item["start"].split("|")[0]
            row["Reg Deadline"] = item["deadline"].split("|")[0]
            return check(row, observations)
        record, _ = pilot("0058", ["12667","0","12667"], "88/team")
        self.assertEqual(record["economics"]["cash"], {"amount": 0, "status": "confirmed_zero"})
        record, _ = pilot("0201", ["","",""], "RM40/player")
        self.assertEqual(record["economics"]["total"]["status"], "unvalued")
        record, _ = pilot("0200", ["54400","8400","46000"], "Free (RM100 deposit)")
        self.assertEqual(record["economics"]["fee"]["deposit"], 100)
        self.assertEqual(record["economics"]["fee"]["min"], 0)
        record, _ = pilot("0216", ["9200","9200","0"], "RM150/player")
        self.assertEqual(record["economics"]["fee"]["max"], 170)
        record, flags = pilot("0164", ["30292","12292","18000"], "RM240–RM400/team")
        self.assertEqual(record["economics"]["total"]["amount"], 30292)
        self.assertIn("T04", flags)
        self.assertIn("P05", pilot("0227", ["2400","2400","0"], "RM200/team")[1])
        self.assertIn("P04", pilot("0198", ["30640","24240","6400"], "RM238–RM338/team")[1])
        self.assertIn("T04", pilot("0210", ["2000","2000","0"], "RM160/team")[1])

    def test_reproducible_and_deployment(self):
        rows = v.read_rows(export(example()))
        snapshot, _ = v.validate(rows, {}, TODAY)
        self.assertEqual(v.encode(snapshot), v.encode(v.validate(rows, {}, TODAY)[0]))
        with patch("sys.argv", ["validate", "--deployed"]), contextlib.redirect_stdout(io.StringIO()):
            with patch.object(v, "download", return_value=v.SNAPSHOT.read_bytes()):
                self.assertEqual(v.main(), 0)
            with patch.object(v, "download", return_value=b"{}"):
                self.assertEqual(v.main(), 1)

    def test_candidate_preflight(self):
        with tempfile.TemporaryDirectory() as folder:
            current = Path(folder) / "current.csv"
            proposed = Path(folder) / "candidate.csv"
            current.write_bytes(export(example()))
            proposed.write_bytes(export(example(ID="MTPB-0901", Status="Draft")))
            with contextlib.redirect_stdout(io.StringIO()), patch.object(v, "SNAPSHOT", Path(folder) / "absent"), patch(
                    "sys.argv", ["validate", "--csv", str(current), "--candidates", str(proposed), "--reports", folder]):
                self.assertEqual(v.main(), 0)
                self.assertIn("E01", (Path(folder) / "candidates/exceptions.csv").read_text())
                self.assertFalse(v.SNAPSHOT.exists())

    def test_public_snapshot(self):
        snap = json.loads(v.SNAPSHOT.read_bytes())
        records = snap["records"]
        self.assertEqual(len({r["ID"] for r in records}), snap["count"])
        allowed = set(v.PUBLIC) | set(v.FIELDS[5:8]) | {"Date Added", "Last Checked", "Entry Fee (RM)",
            "Prize Pool (RM)", "economics", "source_listing_id", "edition_id", "source_verified", "date_conflict"}
        for record in records:
            self.assertEqual(set(record), allowed)
            self.assertIn(record["Status"], ("Verified", "Published"))
