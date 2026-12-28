# Contributing

Bug reports, wrong verdicts and pull requests are welcome.

## Report a wrong verdict

Open a [wrong verdict issue](https://github.com/mithulpranav24012008/panda-fact-checker/issues/new?template=wrong-verdict.yml) with the claim, the verdict you got, and what the textbook says with its chapter.

## Change the code

1. Set up the project with the steps in the [README](README.md#run-it-yourself).
2. Make your change on a branch.
3. Run the same checks as CI:

   ```bash
   npx next typegen
   npm run typecheck
   npm run lint
   npm test
   ```

4. Open a pull request that says what changed and why.

## Changes to prompts or verdicts

A change to `prompts/`, `src/factcheck/` or `src/lib/search/` can move the scores, so run the benchmark before and after:

```bash
npm run eval:hallu
```

Put both results in the pull request, including anything that got worse. Don't tune against the held-out set: it is only a fair test while nobody develops against it.

## Never commit

- `.env.local` or any key
- Textbook text or generated indexes. They are built into `data/`, which Git ignores
