
import argparse
import json
from datetime import date, datetime, timezone

from Backend.Dal.repositories.weekly_summary_repository import (
    save_selection,
    selection_inputs,
)
from Backend.Logic.weekly_selection import rank_stories, week_bounds


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--week-start", required=True, type=date.fromisoformat)
    parser.add_argument("--language", choices=("nl", "en"), default="nl")
    parser.add_argument("--limit", type=int, default=10)
    parser.add_argument("--category-limit", type=int, default=3)
    parser.add_argument(
        "--apply", action="store_true", help="Save an immutable draft selection."
    )
    args = parser.parse_args()
    try:
        start, end = week_bounds(args.week_start)
        if end > datetime.now(timezone.utc):
            raise ValueError("Choose a completed week")
        if not 1 <= args.limit <= 50 or args.category_limit < 1:
            raise ValueError("Limit must be 1..50 and category limit positive")
    except ValueError as exc:
        parser.error(str(exc))
    from Backend.database import SessionLocal

    config = {
        "version": 1,
        "like_weight": 3,
        "read_complete_weight": 2,
        "timezone": "Europe/Amsterdam",
        "limit": args.limit,
        "category_limit": args.category_limit,
        "category_policy": "highest relevance tag; alphabetic tie break",
        "deduplication": "normalized exact title only; review related events manually",
        "event_policy": "occurred and ingested before cutoff; unique users per action; latest weekly reaction",
        "eligibility": "published, primary article published in week, nonblank title and summary, current consent",
        "tie_break": "score desc, likes desc, story UUID asc",
    }
    with SessionLocal() as db:
        # One consistent snapshot; preview cannot write to PostgreSQL.
        db.connection(
            execution_options={
                "isolation_level": "REPEATABLE READ",
                "postgresql_readonly": not args.apply,
            }
        )
        try:
            candidates, events = selection_inputs(db, start, end)
            selected = rank_stories(
                candidates,
                events,
                start,
                end,
                limit=args.limit,
                category_limit=args.category_limit,
            )
            print(
                json.dumps(
                    {
                        "mode": "apply" if args.apply else "preview",
                        "week_start": start,
                        "week_end": end,
                        "eligible_stories": len(candidates),
                        "selected": selected,
                        "scoring_config": config,
                    },
                    default=str,
                    ensure_ascii=False,
                    indent=2,
                )
            )
            if args.apply:
                key, created = save_selection(
                    db, start, end, args.language, selected, config
                )
                db.commit()
                print(
                    f"Summary ID: {key}; selection created: {created}. Existing selections are never overwritten."
                )
            else:
                db.rollback()
        except Exception:
            db.rollback()
            raise


if __name__ == "__main__":
    main()
