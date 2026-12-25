from __future__ import annotations

import logging
from apscheduler.schedulers.background import BackgroundScheduler

logger = logging.getLogger("taskflow.scheduler")
scheduler = BackgroundScheduler()


def _heartbeat_reminder_job() -> None:
    logger.debug("TaskFlow AI reminder scheduler tick completed.")


def start_scheduler() -> None:
    if not scheduler.running:
        scheduler.add_job(
            _heartbeat_reminder_job,
            "interval",
            minutes=15,
            id="taskflow_reminder_check",
            replace_existing=True,
        )
        scheduler.start()
        logger.info("APScheduler started.")


def stop_scheduler() -> None:
    if scheduler.running:
        scheduler.shutdown(wait=False)
        logger.info("APScheduler stopped.")
