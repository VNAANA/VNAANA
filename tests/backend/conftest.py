"""Shared fixtures: a fresh fake database and services for every test."""

import pytest

from Backend.Logic.algorithm_service import AlgorithmService
from Backend.Logic.user_service import UserService
from Backend.Presentation.rate_limit import reset_rate_limits
from tests.backend.unit.algorithm.fakes import (
    FakeAlgorithmRepository,
    FakeStoryRepository,
    FakeUserRepository,
)


@pytest.fixture(autouse=True)
def fresh_rate_limit():
    # Every TestClient request comes from the same address, so without this
    # the requests of earlier tests would count towards the limit of later ones.
    reset_rate_limits()
    yield
    reset_rate_limits()


@pytest.fixture
def repo() -> FakeAlgorithmRepository:
    return FakeAlgorithmRepository()


@pytest.fixture
def users() -> FakeUserRepository:
    return FakeUserRepository()


@pytest.fixture
def algorithm_service(repo, users) -> AlgorithmService:
    # No neutral picks: these tests check the plain ranking. The explore
    # tests build their own service with the real chance.
    return AlgorithmService(algorithm=repo, users=users, explore_chance=0)


@pytest.fixture
def user_service(repo, users) -> UserService:
    # tags, events and articles aren't touched by the code under test here.
    return UserService(
        users=users,
        tags=None,
        events=None,
        stories=FakeStoryRepository(repo.stories),
        articles=None,
        algorithm=repo,
    )
