from os import environ

# Use Playwright's bundled browser if explicitly requested by CI.
CHROMIUM = environ.get('CHROMIUM_PATH', '/usr/bin/chromium') or None
