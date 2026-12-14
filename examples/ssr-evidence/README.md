# Check an interactive page before JavaScript runs

An audit of the initial HTML and a browser test answer different questions. Use the first to check what a reader can learn without executing scripts. Use the second to verify the interaction. Keep the HTML response and the date with your results.

## Two worked examples

1. [Excel, SaaS or a custom web app](https://tanhastudio.com/en/guides/custom-web-app-vs-spreadsheets-saas/) ([Tiếng Việt](https://tanhastudio.com/huong-dan/web-app-hay-excel-saas/)). The guide explains why 15 seats for 12 months equal 180 seat-months. A working calculator is an enhancement. The explanation should still be readable with scripts disabled.
2. [Bảo Sơn project image inventory](https://tanhastudio.com/en/projects/bao-son/#case-section-4). Inspect the original project homepage for image dimensions and responsive candidates. An image count alone cannot establish speed, traffic or ranking.

Both examples are from TanHa Studio projects. To repeat with the CLI from the repository root, use a URL you manage.

~~~sh
node ./bin/f-seo.js audit https://example.com
~~~

## Check the saved HTML independently

Save an unmodified HTML response as page.html. Run the following with Python 3 in the same directory. This uses the standard library and makes no network requests.

~~~python
from html.parser import HTMLParser
from pathlib import Path

class Inventory(HTMLParser):
    def __init__(self):
        super().__init__()
        self.images = []
        self.headings = 0
        self.models = []

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "img":
            self.images.append(a)
        if tag == "h1":
            self.headings += 1
        if "data-cost" in a:
            self.models.append(a["data-cost"])

page = Inventory()
page.feed(Path("page.html").read_text(encoding="utf-8"))
page.close()
print("H1 count", page.headings)
print("Calculator hooks", page.models)
print("Images", len(page.images))
print("With dimensions", sum(bool(i.get("width") and i.get("height")) for i in page.images))
print("Lazy", sum(i.get("loading") == "lazy" for i in page.images))
print("With srcset", sum(bool(i.get("srcset")) for i in page.images))
~~~

On 14 December 2026 the Bảo Sơn homepage sample had 27 image elements, 27 dimension pairs, 25 lazy-loading hints and 22 srcset attributes. These values can change. The parser counts markup, including hidden elements, and skips CSS backgrounds.

## Check the browser separately

Open the comparison guide with JavaScript enabled. In field order, try 10, 50, 100, 400 and 25 in the same currency. Annual totals should be 120 for the spreadsheet, 1,250 for SaaS and 700 for the custom app. The two setup charges apply once. Clear a field to check the validation message. Do not include actual customer amounts in issue reports.
