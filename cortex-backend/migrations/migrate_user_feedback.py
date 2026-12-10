import logging

from database import engine
from models import Base, UserFeedback


logger = logging.getLogger("cortex.migrations.user_feedback")


def init_user_feedback_table():
    Base.metadata.create_all(bind=engine, tables=[UserFeedback.__table__])
    logger.info("Ensured user_feedback table exists.")


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    init_user_feedback_table()

