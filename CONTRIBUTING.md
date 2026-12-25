# Contributing

Start with the [local setup](README.md#run-locally). To try a small change, add a synthetic source passage and expected claim to test_citations.py. Run `python -m unittest -v test_citations` from the repository root.

## Report a problem

Open an issue with the commit, operating system, model provider, steps to reproduce, expected result and actual result. Use invented data in place of private queries. Remove keys, tokens and personal details from logs and screenshots.

## Submit a fix

Create a branch, reproduce the failure, add a regression test and make the smallest change that passes it. In the pull request include the command, output and any untested behavior. For dashboard changes include a screenshot with sample data.

## Maintainer checklist

Review issues and test failures weekly. Check existing pull requests before starting a fix. Before tagging a release, run the citation suite, build the frontend, start the application with a clean configuration and verify a cited report and diagram export. Document any provider requirements and unresolved problems.
