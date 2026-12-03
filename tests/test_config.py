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
    monkeypatch.setattr(cfg, "redis_url", "redis://redis.example.com:6379/0")

    with pytest.raises(RuntimeError) as exc:
        validate_runtime_config()

    message = str(exc.value)
    assert "postgresql+asyncpg://" in message
    assert "HTTPS" in message
    assert "rediss://" in message


def test_production_config_accepts_postgres_and_https_mini_app(monkeypatch):
    _set_valid_secrets(monkeypatch)
    monkeypatch.setattr(cfg, "environment", "production")
    monkeypatch.setattr(cfg, "token", "valid-test-token")
    monkeypatch.setattr(cfg, "admins", [123456])
    monkeypatch.setattr(cfg, "db", "postgresql+asyncpg://user:password@db.example.com:5432/bonvera")
    monkeypatch.setattr(cfg, "webapp_url", "https://bonvera.example.com/app")
    monkeypatch.setattr(cfg, "redis_url", "rediss://default:secret@redis.example.com:6379")

    validate_runtime_config()


def test_production_rejects_reused_security_secrets(monkeypatch):
    _set_valid_secrets(monkeypatch)
    monkeypatch.setenv("PHONE_ENCRYPTION_KEY", "a" * 64)
    monkeypatch.setattr(cfg, "environment", "production")
    monkeypatch.setattr(cfg, "token", "valid-test-token")
    monkeypatch.setattr(cfg, "admins", [123456])
    monkeypatch.setattr(cfg, "db", "postgresql+asyncpg://user:password@db.example.com:5432/bonvera")
    monkeypatch.setattr(cfg, "webapp_url", "https://bonvera.example.com/app")
    monkeypatch.setattr(cfg, "redis_url", "rediss://default:secret@redis.example.com:6379")

    with pytest.raises(RuntimeError, match="должны быть разными секретами"):
        validate_runtime_config()
