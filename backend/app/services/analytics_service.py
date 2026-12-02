import datetime
from typing import List, Dict, Any, Optional
from sqlalchemy import func
from sqlalchemy.orm import Session
from app.db import models

IST_TZ = datetime.timezone(datetime.timedelta(hours=5, minutes=30))


def _today_ist() -> str:
    return datetime.datetime.now(IST_TZ).strftime("%Y-%m-%d")


class AnalyticsService:
    @staticmethod
    def _compute_metrics_from_data(chapter: models.Chapter, completed_quizzes: List[models.Quiz]) -> Dict[str, Any]:
        """Compute readiness metrics for a chapter from preloaded quiz records without extra DB queries."""
        quiz_count = len(completed_quizzes)
        if quiz_count > 0:
            total_score = sum(q.score for q in completed_quizzes)
            total_possible = sum(q.total_marks for q in completed_quizzes)
            accuracy = round((total_score / total_possible) * 100, 1) if total_possible > 0 else 0.0
            quiz_done = True
        else:
            accuracy = 0.0
            quiz_done = bool(getattr(chapter, "quiz_done", False))

        video_done = bool(getattr(chapter, "video_done", False))
        notes_done = bool(getattr(chapter, "notes_done", False))
        pyq_done = bool(getattr(chapter, "pyq_done", False))

        steps_done = sum(1 for s in (video_done, notes_done, pyq_done, quiz_done) if s)
        is_fully_completed = bool(video_done and notes_done and pyq_done and quiz_done)

        # Accuracy contributes 65%, 4-step completion bonus contributes 25%, quiz repetition contributes 10%
        completion_bonus = (steps_done / 4.0) * 25.0
        repetition_bonus = min(quiz_count * 5.0, 10.0)
        readiness_index = min(100.0, round((accuracy * 0.65) + completion_bonus + repetition_bonus, 1))

        is_high_weightage = (chapter.weightage_percent >= 15.0) or (chapter.weightage_marks >= 15.0)
        is_high_accuracy = accuracy >= 70.0

        if is_high_weightage and not is_high_accuracy:
            priority_quadrant = "URGENT FOCUS"
            reason = f"High exam weightage ({chapter.weightage_percent}%), currently at {steps_done}/4 steps. Complete video, notes, PYQs and quiz!"
        elif is_high_weightage and is_high_accuracy:
            priority_quadrant = "STRENGTH"
            reason = f"Excellent mastery ({accuracy}% accuracy) in a high-yield topic ({chapter.weightage_percent}% weightage)."
        elif not is_high_weightage and not is_high_accuracy:
            priority_quadrant = "REVIEW LATER"
            reason = f"Lower weightage ({chapter.weightage_percent}%). Focus on high-yield chapters first before revising."
        else:
            priority_quadrant = "MAINTAIN"
            reason = f"Good grasp ({accuracy}% accuracy) on a low-weightage chapter ({chapter.weightage_percent}%)."

        return {
            "accuracy": accuracy,
            "readiness_index": readiness_index,
            "quiz_count": quiz_count,
            "video_done": video_done,
            "notes_done": notes_done,
            "pyq_done": pyq_done,
            "quiz_done": quiz_done,
            "steps_done": steps_done,
            "total_steps": 4,
            "is_completed": is_fully_completed,
            "priority_quadrant": priority_quadrant,
            "reason": reason
        }

    @staticmethod
    def calculate_chapter_metrics(db: Session, chapter_id: int, commit: bool = True) -> Dict[str, Any]:
        """
        Calculates accuracy, readiness index, focus quadrant, and strict 4-step completion for a given chapter:
        1. Video Lecture (video_done)
        2. Revision Notes (notes_done)
        3. PYQ Practice (pyq_done)
        4. Module Quiz (quiz_done)
        Only when all 4 are true is the chapter considered completed (is_completed = True).
        """
        chapter = db.query(models.Chapter).filter(models.Chapter.id == chapter_id).first()
        if not chapter:
            return {
                "accuracy": 0.0,
                "readiness_index": 0.0,
                "quiz_count": 0,
                "video_done": False,
                "notes_done": False,
                "pyq_done": False,
                "quiz_done": False,
                "steps_done": 0,
                "total_steps": 4,
                "is_completed": False,
                "priority_quadrant": "URGENT FOCUS",
                "reason": "Chapter not found."
            }

        quizzes = db.query(models.Quiz).filter(
            models.Quiz.chapter_id == chapter_id,
            models.Quiz.is_completed == True
        ).all()

        metrics = AnalyticsService._compute_metrics_from_data(chapter, quizzes)
        chapter.quiz_done = metrics["quiz_done"]
        chapter.is_completed = metrics["is_completed"]

        # Save/update cache in ReadinessMetric model
        metric = db.query(models.ReadinessMetric).filter(models.ReadinessMetric.chapter_id == chapter_id).first()
        if not metric:
            metric = models.ReadinessMetric(
                chapter_id=chapter_id,
                accuracy_score=metrics["accuracy"],
                quiz_count=metrics["quiz_count"],
                readiness_index=metrics["readiness_index"],
                priority_level=metrics["priority_quadrant"]
            )
            db.add(metric)
        else:
            metric.accuracy_score = metrics["accuracy"]
            metric.quiz_count = metrics["quiz_count"]
            metric.readiness_index = metrics["readiness_index"]
            metric.priority_level = metrics["priority_quadrant"]

        if commit:
            db.commit()

        return metrics

    @staticmethod
    def get_subjects_readiness_summary(db: Session, subject_ids: List[int]) -> Dict[int, Dict[str, Any]]:
        """
        Bulk-computes chapter counts, PYQ counts, and overall readiness for all subjects
        using only 3 bulk queries (eliminates N+1 round-trips).
        """
        if not subject_ids:
            return {}

        chapters = db.query(models.Chapter).filter(models.Chapter.subject_id.in_(subject_ids)).all()
        pyq_rows = (
            db.query(models.PYQDocument.subject_id, func.count(models.PYQDocument.id))
            .filter(models.PYQDocument.subject_id.in_(subject_ids))
            .group_by(models.PYQDocument.subject_id)
            .all()
        )
        completed_quizzes = (
            db.query(models.Quiz.chapter_id, models.Quiz.score, models.Quiz.total_marks)
            .filter(models.Quiz.subject_id.in_(subject_ids), models.Quiz.is_completed == True)
            .all()
        )

        pyq_counts = {sid: cnt for sid, cnt in pyq_rows}
        quizzes_by_ch: Dict[int, List[Any]] = {}
        for q in completed_quizzes:
            quizzes_by_ch.setdefault(q.chapter_id, []).append(q)

        chapters_by_sub: Dict[int, List[models.Chapter]] = {sid: [] for sid in subject_ids}
        for ch in chapters:
            chapters_by_sub.setdefault(ch.subject_id, []).append(ch)

        summary: Dict[int, Dict[str, Any]] = {}
        for sid in subject_ids:
            sub_chapters = chapters_by_sub.get(sid, [])
            total_weightage = sum(ch.weightage_percent for ch in sub_chapters) or 100.0
            weighted_readiness_sum = 0.0
            for ch in sub_chapters:
                metrics = AnalyticsService._compute_metrics_from_data(ch, quizzes_by_ch.get(ch.id, []))
                weighted_readiness_sum += (ch.weightage_percent / total_weightage) * metrics["readiness_index"]
            summary[sid] = {
                "chapter_count": len(sub_chapters),
                "pyq_count": pyq_counts.get(sid, 0),
                "overall_readiness": round(weighted_readiness_sum, 1),
            }
        return summary

    @staticmethod
    def get_subject_readiness_report(db: Session, subject_id: int) -> Dict[str, Any]:
        """
        Generates the full Strategic Exam Readiness Report across all chapters using bulk queries.
        """
        subject = db.query(models.Subject).filter(models.Subject.id == subject_id).first()
        if not subject:
            return None

        chapters = (
            db.query(models.Chapter)
            .filter(models.Chapter.subject_id == subject_id)
            .order_by(models.Chapter.order)
            .all()
        )

        ch_ids = [ch.id for ch in chapters]
        quizzes_by_ch: Dict[int, List[models.Quiz]] = {}
        metrics_by_ch: Dict[int, models.ReadinessMetric] = {}
        if ch_ids:
            completed_quizzes = (
                db.query(models.Quiz)
                .filter(models.Quiz.chapter_id.in_(ch_ids), models.Quiz.is_completed == True)
                .all()
            )
            for q in completed_quizzes:
                quizzes_by_ch.setdefault(q.chapter_id, []).append(q)

            existing_metrics = (
                db.query(models.ReadinessMetric)
                .filter(models.ReadinessMetric.chapter_id.in_(ch_ids))
                .all()
            )
            metrics_by_ch = {m.chapter_id: m for m in existing_metrics}

        all_topics = []
        urgent_topics = []
        weighted_readiness_sum = 0.0
        total_weightage = sum(ch.weightage_percent for ch in chapters) or 100.0
        dirty = False

        for ch in chapters:
            metrics = AnalyticsService._compute_metrics_from_data(ch, quizzes_by_ch.get(ch.id, []))

            if bool(ch.quiz_done) != metrics["quiz_done"]:
                ch.quiz_done = metrics["quiz_done"]
                dirty = True
            if bool(ch.is_completed) != metrics["is_completed"]:
                ch.is_completed = metrics["is_completed"]
                dirty = True

            cached_metric = metrics_by_ch.get(ch.id)
            if not cached_metric:
                db.add(models.ReadinessMetric(
                    chapter_id=ch.id,
                    accuracy_score=metrics["accuracy"],
                    quiz_count=metrics["quiz_count"],
                    readiness_index=metrics["readiness_index"],
                    priority_level=metrics["priority_quadrant"]
                ))
                dirty = True
            elif (
                cached_metric.accuracy_score != metrics["accuracy"]
                or cached_metric.quiz_count != metrics["quiz_count"]
                or cached_metric.readiness_index != metrics["readiness_index"]
                or cached_metric.priority_level != metrics["priority_quadrant"]
            ):
                cached_metric.accuracy_score = metrics["accuracy"]
                cached_metric.quiz_count = metrics["quiz_count"]
                cached_metric.readiness_index = metrics["readiness_index"]
                cached_metric.priority_level = metrics["priority_quadrant"]
                dirty = True

            topic_data = {
                "chapter_id": ch.id,
                "chapter_name": ch.name,
                "weightage_percent": round(ch.weightage_percent, 1),
                "weightage_marks": round(ch.weightage_marks, 1),
                "accuracy_score": metrics["accuracy"],
                "readiness_index": metrics["readiness_index"],
                "quiz_attempts": metrics["quiz_count"],
                "video_done": metrics.get("video_done", False),
                "notes_done": metrics.get("notes_done", False),
                "pyq_done": metrics.get("pyq_done", False),
                "quiz_done": metrics.get("quiz_done", False),
                "steps_done": metrics.get("steps_done", 0),
                "total_steps": 4,
                "is_completed": metrics["is_completed"],
                "priority_quadrant": metrics["priority_quadrant"],
                "reason": metrics["reason"]
            }
            all_topics.append(topic_data)

            if metrics["priority_quadrant"] == "URGENT FOCUS":
                urgent_topics.append(topic_data)

            fraction = (ch.weightage_percent / total_weightage)
            weighted_readiness_sum += fraction * metrics["readiness_index"]

        if dirty:
            db.commit()

        overall_readiness_index = round(weighted_readiness_sum, 1)

        # Tactical recommendation
        if len(urgent_topics) > 0:
            top_urgent = urgent_topics[0]["chapter_name"]
            recommendation = f"Immediate action required on '{top_urgent}' ({urgent_topics[0]['weightage_percent']}% weightage). Take a targeted 10-question practice quiz and review the concept notes today."
        elif overall_readiness_index >= 80.0:
            recommendation = "Outstanding exam preparation! All high-yield topics are well secured. Take full-syllabus mock papers to lock in top grades."
        else:
            recommendation = "Steady progress. Continue completing chapters and maintaining quiz scores above 75%."

        completed_count = sum(1 for ch in chapters if ch.is_completed)
        course_completion_pct = round((completed_count / len(chapters)) * 100, 1) if chapters else 0.0

        return {
            "subject_id": subject.id,
            "subject_name": subject.name,
            "total_marks": subject.total_marks,
            "overall_readiness_index": overall_readiness_index,
            "completed_chapters_count": completed_count,
            "course_completion_pct": course_completion_pct,
            "total_chapters_count": len(chapters),
            "urgent_topics": urgent_topics,
            "all_topics": all_topics,
            "recommendation": recommendation
        }

    @staticmethod
    def log_activity(
        db: Session,
        subject_id: Optional[int],
        chapter_id: Optional[int],
        activity_type: str,
        title: str,
        details: str = "",
        status: str = "Completed",
        logged_date: Optional[str] = None,
        commit: bool = False
    ) -> models.StudyActivityLog:
        """Persist a dated study, module, or quiz activity entry."""
        clean_date = (logged_date or "").strip() or _today_ist()
        entry = models.StudyActivityLog(
            subject_id=subject_id,
            chapter_id=chapter_id,
            activity_type=activity_type,
            title=title[:300],
            details=details,
            status=status[:50],
            logged_date=clean_date[:20],
            created_at=datetime.datetime.utcnow(),
        )
        db.add(entry)
        if commit:
            db.commit()
            db.refresh(entry)
        return entry

    @staticmethod
    def get_activity_logs(db: Session, subject_id: Optional[int] = None, limit: int = 200) -> List[Dict[str, Any]]:
        """Return date-ordered study activity entries across all subjects (or filtered by subject)."""
        if db.query(models.StudyActivityLog.id).first() is None:
            # One-time backfill from existing completed quizzes and completed chapters
            chapters_map = {c.id: c for c in db.query(models.Chapter).all()}
            completed_quizzes = (
                db.query(models.Quiz)
                .filter(models.Quiz.is_completed == True)
                .order_by(models.Quiz.completed_at.desc())
                .all()
            )
            created_any = False
            for q in completed_quizzes:
                ch = chapters_map.get(q.chapter_id)
                q_date = (
                    q.completed_at.replace(tzinfo=datetime.timezone.utc).astimezone(IST_TZ).strftime("%Y-%m-%d")
                    if q.completed_at
                    else _today_ist()
                )
                db.add(models.StudyActivityLog(
                    subject_id=q.subject_id,
                    chapter_id=q.chapter_id,
                    activity_type="Quiz",
                    title=ch.name if ch else q.title,
                    details=f"Scored {q.score} / {q.total_marks} Marks ({q.accuracy_percent}%)",
                    status=f"{q.accuracy_percent}% Accuracy",
                    logged_date=q_date,
                    created_at=q.completed_at or datetime.datetime.utcnow(),
                ))
                created_any = True

            for ch in chapters_map.values():
                if ch.is_completed:
                    c_date = (
                        ch.completed_at.replace(tzinfo=datetime.timezone.utc).astimezone(IST_TZ).strftime("%Y-%m-%d")
                        if ch.completed_at
                        else _today_ist()
                    )
                    db.add(models.StudyActivityLog(
                        subject_id=ch.subject_id,
                        chapter_id=ch.id,
                        activity_type="Module",
                        title=ch.name,
                        details="Completed full module (Video, Notes, PYQs & Quiz)",
                        status="Completed",
                        logged_date=c_date,
                        created_at=ch.completed_at or datetime.datetime.utcnow(),
                    ))
                    created_any = True
            if created_any:
                db.commit()

        subjects_map = {s.id: s for s in db.query(models.Subject).all()}
        query = db.query(models.StudyActivityLog)
        if subject_id is not None:
            query = query.filter(models.StudyActivityLog.subject_id == subject_id)

        rows = (
            query.order_by(models.StudyActivityLog.logged_date.desc(), models.StudyActivityLog.created_at.desc())
            .limit(limit)
            .all()
        )

        out = []
        for row in rows:
            sub = subjects_map.get(row.subject_id)
            out.append({
                "id": row.id,
                "subject_id": row.subject_id,
                "subject_code": sub.code if sub and sub.code else "GEN",
                "subject_name": sub.name if sub else "General",
                "chapter_id": row.chapter_id,
                "activity_type": row.activity_type,
                "title": row.title,
                "details": row.details or "",
                "status": row.status or "Completed",
                "logged_date": row.logged_date,
                "created_at": row.created_at,
            })
        return out


analytics_service = AnalyticsService()
