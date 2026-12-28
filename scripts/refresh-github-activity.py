"""Refresh the portfolio heatmap from the public GitHub profile calendar."""

from datetime import date
from html.parser import HTMLParser
import json
from pathlib import Path
import re
from urllib.error import URLError
from urllib.request import Request, urlopen

URL = "https://github.com/users/ShubhiDixit09/contributions"
PUBLIC_API = "https://github-contributions-api.jogruber.de/v4/ShubhiDixit09?y=last"
COLORS = ("#e4e7de", "#c1d9b4", "#8ebf80", "#4d8e56", "#246641")
OUTPUT = Path(__file__).resolve().parents[1] / "assets/github-activity.svg"


class Calendar(HTMLParser):
    def __init__(self):
        super().__init__()
        self.cells = {}
        self.counts = {}
        self.tooltip = None

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "td" and {"data-date", "data-level", "id"} <= attrs.keys():
            self.cells[attrs["id"]] = (
                date.fromisoformat(attrs["data-date"]),
                int(attrs["data-level"]),
            )
        if tag == "tool-tip":
            self.tooltip = attrs.get("for")

    def handle_data(self, data):
        match = re.match(r"(No|[\d,]+) contributions?\b", data.strip())
        if self.tooltip in self.cells and match:
            value = match.group(1)
            self.counts[self.tooltip] = 0 if value == "No" else int(value.replace(",", ""))

    def handle_endtag(self, tag):
        if tag == "tool-tip":
            self.tooltip = None


def render(days):
    days = sorted(days)
    if not 350 <= len(days) <= 375 or (days[-1][0] - days[0][0]).days != len(days) - 1:
        raise ValueError("Expected a complete year of daily contributions")
    total = sum(count for _, _, count in days)
    heading = f"{total:,} contributions in the last year"
    svg = [
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 850 180" role="img">',
        f'<title>{heading}</title>',
        f'<desc>GitHub contribution activity through {days[-1][0]}.</desc>',
        '<rect width="850" height="180" fill="#fffdf8"/>',
        f'<text x="14" y="24" fill="#172723" font-family="system-ui" font-size="17" font-weight="600">{heading}</text>',
    ]
    for label, row in (("Mon", 1), ("Wed", 3), ("Fri", 5)):
        svg.append(f'<text x="14" y="{62 + row * 14}" fill="#4d5956" font-family="system-ui" font-size="11">{label}</text>')
    offset = (days[0][0].weekday() + 1) % 7
    last_label_x = 13
    for index, (day, level, count) in enumerate(days):
        week, row = divmod(index + offset, 7)
        x, y = 49 + 14 * week, 52 + 14 * row
        if (index == 0 or day.day == 1) and x - last_label_x >= 36:
            svg.append(f'<text x="{x}" y="44" fill="#4d5956" font-family="system-ui" font-size="11">{day:%b}</text>')
            last_label_x = x
        svg.append(f'<rect x="{x}" y="{y}" width="11" height="11" rx="2" fill="{COLORS[level]}"><title>{day:%Y-%m-%d}: {count:,}</title></rect>')
    svg.append('<text x="14" y="167" fill="#4d5956" font-family="system-ui" font-size="11">Less</text>')
    for index, color in enumerate(COLORS):
        svg.append(f'<rect x="{44 + index * 14}" y="157" width="11" height="11" rx="2" fill="{color}"/>')
    svg.append('<text x="120" y="167" fill="#4d5956" font-family="system-ui" font-size="11">More</text>')
    svg.append("</svg>")
    return "\n".join(svg) + "\n"


def fetch(url):
    request = Request(url, headers={"User-Agent": "ShubhiDixit09 portfolio calendar"})
    with urlopen(request, timeout=30) as response:
        return response.read().decode("utf-8")


def fetch_github_calendar():
    calendar = Calendar()
    calendar.feed(fetch(URL))
    return [(day, level, calendar.counts[key]) for key, (day, level) in calendar.cells.items()]


def fetch_public_api_calendar():
    print("Using the public contribution calendar API.")
    return [
        (date.fromisoformat(day["date"]), day["level"], day["count"])
        for day in json.loads(fetch(PUBLIC_API))["contributions"]
    ]


if __name__ == "__main__":
    try:
        image = render(fetch_github_calendar())
    except (URLError, KeyError, ValueError, IndexError):
        image = render(fetch_public_api_calendar())
    OUTPUT.write_text(image, encoding="utf-8", newline="\n")
