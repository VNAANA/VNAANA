from types import SimpleNamespace
from unittest.mock import Mock

import pytest

torch = pytest.importorskip(
    "torch",
    reason="PyTorch is an optional dependency for genre classification tests",
)
from Backend.Logic.genre_classification_service import (
    VNAANA_GENRES,
    GenreClassificationService,
    _get_labels,
)


@pytest.mark.parametrize(
    ("story_context", "expected_text"),
    [
        ("  Article text  ", "Headline\n\nArticle text"),
        (None, "Headline"),
        ("  ", "Headline"),
    ],
)
def test_classification_tokenizes_title_and_optional_context(story_context, expected_text):
    labels = VNAANA_GENRES[::-1]
    model_config = SimpleNamespace(
        id2label=dict(enumerate(labels)), num_labels=len(labels)
    )
    tokenizer = Mock(return_value={"input_ids": torch.tensor([[1]])})
    probabilities = torch.tensor([[0.61, 0.59, 0.95, 0.8] + [0.1] * 8])
    model = Mock(return_value=SimpleNamespace(logits=torch.logit(probabilities)))
    service = GenreClassificationService(
        model=model,
        tokenizer=tokenizer,
        labels=_get_labels(SimpleNamespace(config=model_config), None),
        torch_module=torch,
        device="cpu",
    )

    predictions = service.classify(title="  Headline  ", context=story_context)

    tokenizer.assert_called_once_with(
        expected_text, truncation=True, max_length=256, return_tensors="pt"
    )
    assert [prediction.tag for prediction in predictions] == [
        labels[2],
        labels[3],
        labels[0],
    ]
    assert [prediction.score for prediction in predictions] == pytest.approx(
        [0.95, 0.8, 0.61]
    )


def test_classification_caps_predictions_at_three():
    tokenizer = Mock(return_value={"input_ids": torch.tensor([[1]])})
    probabilities = torch.tensor([[0.61, 0.7, 0.95, 0.8] + [0.1] * 8])
    service = GenreClassificationService(
        model=Mock(return_value=SimpleNamespace(logits=torch.logit(probabilities))),
        tokenizer=tokenizer,
        labels=VNAANA_GENRES,
        torch_module=torch,
        device="cpu",
    )

    assert [p.tag for p in service.classify(title="Headline", context=None)] == [
        VNAANA_GENRES[2],
        VNAANA_GENRES[3],
        VNAANA_GENRES[1],
    ]
