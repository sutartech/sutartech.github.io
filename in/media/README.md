# Approved public product screenshots

This directory is public. Never upload private dashboards, government or employee records, personal information, access tokens, internal URLs or screenshots of authenticated data. Use fictional or sanitised demonstration content and obtain approval before publication.

Add PNG, JPEG, WebP or AVIF screenshots directly to this folder. Use descriptive lowercase filenames. Prefer WebP, no more than 1600 pixels wide and 350 KB per image. Edit catalogue.json with the exact public product HTTPS URL and an array of up to six screenshots. Each screenshot needs a src beginning /in/media/, a meaningful alt description, width and height in pixels. Example schema (fictional, not published):

    {"version":1,"products":[{"url":"https://example.com/","screenshots":[{"src":"/in/media/sample.webp","alt":"Sample interface with fictional data","width":1200,"height":800}]}]}

Only products present in the approved catalogue can display matching images. Removing a product hides its gallery, but does not remove files from this public repository or Git history. Never rely on deletion to protect confidential material. No real screenshot is included in this release.
