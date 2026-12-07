"""ProviderRepository on the real migrated Postgres database (setup in ../conftest.py)."""

import uuid

import pytest
from sqlalchemy.exc import IntegrityError
from sqlalchemy import text

from Backend.Dal.repositories.provider_repository import ProviderRepository


@pytest.fixture
def repo(db) -> ProviderRepository:
    return ProviderRepository(db)


def add_provider(repo, name="NOS", domain="nos.nl", **fields):
    return repo.add(name=name, domain=domain, reliability_status="verified", **fields)


def test_an_added_provider_comes_back_with_its_fields(db, repo):
    provider = add_provider(repo, country_code="NL")
    db.commit()

    assert provider.id is not None
    assert (provider.name, provider.domain, provider.country_code) == ("NOS", "nos.nl", "NL")
    assert provider.reliability_status == "verified"
    assert provider.is_enabled is True


def test_disabled_provider_round_trips(repo, new_session):
    provider = add_provider(repo, is_enabled=False)
    fresh = ProviderRepository(new_session())
    assert fresh.get(provider.id).is_enabled is False
    assert fresh.get_by_domain(provider.domain).is_enabled is False
    assert fresh.list_all()[0].is_enabled is False


def test_database_defaults_provider_to_enabled(db):
    enabled = db.execute(text(
        "INSERT INTO providers (id, name, domain, reliability_status) "
        "VALUES (:id, 'Default', 'default.test', 'verified') RETURNING is_enabled"
    ), {"id": uuid.uuid4()}).scalar_one()
    assert enabled is True


def test_database_rejects_null_enabled(db):
    with pytest.raises(IntegrityError), db.begin_nested():
        db.execute(text(
            "INSERT INTO providers (id, name, domain, reliability_status, is_enabled) "
            "VALUES (:id, 'Null', 'null.test', 'verified', NULL)"
        ), {"id": uuid.uuid4()})


def test_the_database_fills_in_created_at(db, repo):
    provider = add_provider(repo)
    db.commit()

    assert provider.created_at is not None


def test_a_provider_can_be_found_by_id(db, repo):
    provider = add_provider(repo)
    db.commit()
    db.expire_all()

    assert repo.get(provider.id) == provider
    assert repo.get(uuid.uuid4()) is None


def test_a_provider_can_be_found_by_domain(db, repo):
    nos = add_provider(repo)
    db.commit()

    assert repo.get_by_domain("nos.nl") == nos
    assert repo.get_by_domain("bbc.co.uk") is None


def test_domains_are_unique(db, repo):
    add_provider(repo)
    db.commit()

    with pytest.raises(IntegrityError):
        add_provider(repo, name="NOS again")


def test_all_providers_are_listed_by_name(db, repo):
    add_provider(repo, "NOS", "nos.nl")
    add_provider(repo, "BBC", "bbc.co.uk")
    add_provider(repo, "Reuters", "reuters.com")
    db.commit()

    assert [provider.name for provider in repo.list_all()] == ["BBC", "NOS", "Reuters"]
