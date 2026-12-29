# Contributing

Use an isolated database and synthetic events. Read [installation](INSTALLATION.md) first. Change the generator and regenerate the five exports with `node tools/generate.mjs`. Keep IDs stable. Review the resulting JSON diff. Include a regression test and run [the acceptance suite](TESTING.md).

Describe operator impact, recovery and any migration in the pull request. Exclude credentials, private editor state and real briefs. Report sensitive issues privately.
