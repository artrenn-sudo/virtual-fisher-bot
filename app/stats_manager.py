#------------------------ IMPORTS --------------------------#
from dataclasses import dataclass, field
from time import time
import json
import os
import re

@dataclass
class StatsManager:
    trips: int = 0
    total_fish: int = 0
    total_crates: int = 0
    total_xp: int = 0
    total_money: float = 0
    history: list[dict] = field(default_factory=list)
    max_history: int = 100
    file_path: str = './dashboard/stats.json'
    start_time: float = 0

    def __post_init__(self):
        os.makedirs(os.path.dirname(self.file_path), exist_ok=True)
        self.load()
        if self.start_time == 0:
            self.start_time = time()

    def load(self):
        try:
            if os.path.exists(self.file_path):
                with open(self.file_path, 'r') as f:
                    data = json.load(f)
                    self.trips = data.get("trips", 0)
                    self.total_fish = data.get("total_fish", 0)
                    self.total_crates = data.get("total_crates", 0)
                    self.total_xp = data.get("total_xp", 0)
                    self.total_money = data.get("total_money", 0)
                    self.history = data.get("history", [])
                    self.start_time = data.get("start_time", time())

                    # Detect corrupted data and recalculate from history
                    if self.total_crates > 100000 or self.total_money > 100000000000:
                        self._recalculate_from_history()
        except Exception:
            self.history = []

    def _recalculate_from_history(self):
        """Recalculate totals from history when data is corrupted."""
        self.trips = len(self.history)
        self.total_fish = sum(h.get("fish", 0) for h in self.history)
        self.total_crates = sum(h.get("crates", 0) for h in self.history)
        self.total_xp = sum(h.get("xp", 0) for h in self.history)
        self.total_money = sum(h.get("money", 0) for h in self.history)
        self.save()

    def parse_fishing_result(self, description: str) -> dict:
        """Parse Virtual Fisher message to extract fish, money, XP, crates."""
        result = {
            "fish": 0,
            "money": 0,
            "xp": 0,
            "crates": 0
        }

        if not description:
            return result

        for line in description.split('\n'):
            line = line.strip()
            if not line:
                continue

            # Count fish - pattern: "17 🐡 Pufferfish" (number at start followed by emoji)
            # Match lines starting with a number followed by space
            fish_match = re.match(r'^(\d+)\s*[^\d\s]', line)
            if fish_match:
                # Make sure it's not XP or money line
                if not any(x in line.lower() for x in ['xp', 'sold', 'have', 'boost', 'crate', 'chest']):
                    result["fish"] += int(fish_match.group(1))

            # Extract XP - pattern: "+1,455 XP" or "+2,655 XP"
            if 'xp' in line.lower():
                xp_match = re.search(r'\+?([\d,]+)\s*xp', line.lower())
                if xp_match:
                    result["xp"] = int(xp_match.group(1).replace(',', ''))

            # Extract money sold - pattern: "You sold them for $44,786."
            if 'sold them for' in line.lower():
                money_match = re.search(r'\$([\d,]+)', line)
                if money_match:
                    result["money"] = int(money_match.group(1).replace(',', ''))

            # Count crates - pattern: "You found an epic crate" or "You found a crate"
            if 'found' in line.lower() and 'crate' in line.lower():
                result["crates"] += 1

        return result

    def add_fishing_record(self, description: str):
        """Add a fishing trip record."""
        parsed = self.parse_fishing_result(description)

        self.trips += 1
        self.total_fish += parsed["fish"]
        self.total_crates += parsed["crates"]
        self.total_xp += parsed["xp"]
        self.total_money += parsed["money"]

        record = {
            "timestamp": int(time()),
            "fish": parsed["fish"],
            "money": parsed["money"],
            "xp": parsed["xp"],
            "crates": parsed["crates"]
        }
        self.history.append(record)

        if len(self.history) > self.max_history:
            self.history.pop(0)

        self.save()

    def save(self):
        data = {
            "last_update": int(time()),
            "start_time": int(self.start_time),
            "trips": self.trips,
            "total_fish": self.total_fish,
            "total_crates": self.total_crates,
            "total_xp": self.total_xp,
            "total_money": self.total_money,
            "history": self.history
        }
        with open(self.file_path, 'w') as f:
            json.dump(data, f)

    def reset(self):
        """Reset all stats."""
        self.trips = 0
        self.total_fish = 0
        self.total_crates = 0
        self.total_xp = 0
        self.total_money = 0
        self.history = []
        self.start_time = time()
        self.save()

stats_manager = StatsManager()
