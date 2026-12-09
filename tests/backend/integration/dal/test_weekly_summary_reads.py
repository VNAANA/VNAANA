from datetime import datetime, timedelta, timezone

from Backend.Dal.models import Story, WeeklySummary, WeeklySummaryStory
from Backend.Dal.repositories.weekly_summary_repository import WeeklySummaryRepository


def test_public_reads_hide_unpublished_and_order_sources(db):
    start = datetime(2026, 11, 2, tzinfo=timezone.utc)
    rows = []
    for index, (status, language) in enumerate(
        [
            ("published", "nl"),
            ("published", "nl"),
            ("published", "en"),
            ("draft", "nl"),
            ("failed", "nl"),
        ]
    ):
        week = start + timedelta(days=index * 7)
        rows.append(
            WeeklySummary(
                week_start=week,
                week_end=week + timedelta(days=7),
                language=language,
                status=status,
                scoring_config={},
            )
        )
    db.add_all(rows)
    story = Story(title="Source")
    other = Story(title="Other")
    db.add_all([story, other])
    db.flush()
    for rank, source in ((2, story), (1, other)):
        db.add(
            WeeklySummaryStory(
                summary_id=rows[1].id,
                story_id=source.id,
                rank=rank,
                source_title=source.title,
                source_summary="Text",
                like_count=1,
                read_complete_count=0,
                popularity_score=3,
            )
        )
    db.flush()
    repo = WeeklySummaryRepository(db)
    assert [r["id"] for r in repo.list_published(language="nl", limit=1, offset=1)] == [
        rows[0].id
    ]
    assert len(repo.list_published()) == 3
    assert repo.get_published(rows[3].id) is None
    assert repo.get_published(rows[4].id) is None
    result = repo.get_published(rows[1].id)
    assert [s["rank"] for s in result["stories"]] == [1, 2]
    assert "scoring_config" not in result
