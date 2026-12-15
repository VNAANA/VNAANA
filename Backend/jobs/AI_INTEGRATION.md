# Local Story summarisation and genre classification

The current workflow runs AI processing locally against already grouped Stories
and saves the results to the configured Supabase database.

## Story summarisation job

The scheduled news pipeline does not run the summarisation job. When the job
runs with the default Groq provider and `source_aware` profile, single-article
Stories use GPT-OSS-120B with V1 and multi-article Stories use Qwen with V5.
Set `GROQ_API_KEY` and the Supabase `DATABASE_URL` in the local environment or
`Backend/.env`. Keep credentials out of Git.

To use GPT-OSS-120B with V1 for multi-article Stories too, set
`STORY_SUMMARY_GROQ_PROFILE=stable` in the job environment or `Backend/.env`.

| Setting | Default | Scope |
|---|---:|---|
| `STORY_SUMMARY_GROQ_TOKEN_BUDGET` | `20000` | Estimated input plus reserved completion tokens for both Groq profiles. |
| `STORY_SUMMARY_QWEN_MAX_COMPLETION_TOKENS` | `4096` | Qwen multi-article V5 only. Accepted range: 1–16,384. GPT-OSS remains at 512. |

To restore the previous limits, set the two values to `8000` and `2048` in
the job environment. Preflight uses the configured completion reserve and skips
oversized inputs without truncation. Reasoning shares the completion budget
with visible text. The job still rejects incomplete output and summaries over
2,500 characters.

Run `python -m Backend.jobs.summarize_grouped_stories STORY_ID` to generate a
candidate locally. Add `--save` to write the summary to `stories.summary`, or use
`--backfill LIMIT --save` for a batch. The job skips Stories with existing
summaries and rechecks the input before saving. Keep the local result records
to resume a backfill.

## Genre classification

See the [genre classification guide](../GENRE_CLASSIFICATION.md) for the local
RobBERT checkpoint and configuration. The existing
`classify_grouped_stories()` batch takes IDs of committed Stories and saves
tags and scores to `story_tags` for eligible, untagged Stories. The local
news pipeline can invoke this batch after grouping when
`GENRE_CLASSIFICATION_PIPELINE_ENABLED=true`. That setting defaults to false.

## Azure deployment

The main-branch deployment updates the API and scheduled news pipeline images.
Deploying those images does not schedule the standalone summarisation job.
The current local workflow requires no Azure job or model configuration
changes.
