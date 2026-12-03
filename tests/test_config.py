import pytest

from bot.config import cfg, validate_runtime_config


def _set_valid_secrets(monkeypatch):
    monkeypatch.setenv("HASH_SALT", "a" * 64)
    monkeypatch.setenv("PHONE_ENCRYPTION_KEY", "b" * 64)
    monkeypatch.setenv("POSTBACK_SECRET", "c" * 64)
    monkeypatch.setenv("POSTGRES_PASSWORD", "d" * 32)


def test_production_requires_postgres_and_https_mini_app(monkeypatch):
    _set_valid_secrets(monkeypatch)
    monkeypatch.setattr(cfg, "environment", "production")
    monkeypatch.setattr(cfg, "token", "valid-test-token")
    monkeypatch.setattr(cfg, "admins", [123456])
    monkeypatch.setattr(cfg, "db", "sqlite+aiosqlite:///bot.db")
    monkeypatch.setattr(cfg, "webapp_url", "http://bonvera.example.com/app")

    with pytest.raises(RuntimeError) as exc:
        validate_runtime_config()

    message = str(exc.value)
    assert "postgresql+asyncpg://" in message
    assert "HTTPS" in message


def test_production_config_accepts_postgres_and_https_mini_app(monkeypatch):
    _set_valid_secrets(monkeypatch)
    monkeypatch.setattr(cfg, "environment", "production")
    monkeypatch.setattr(cfg, "token", "valid-test-token")
    monkeypatch.setattr(cfg, "admins", [123456])
    monkeypatch.setattr(cfg, "db", "postgresql+asyncpg://user:password@db.example.com:5432/bonvera")
    monkeypatch.setattr(cfg, "webapp_url", "https://bonvera.example.com/app")

    validate_runtime_config()
