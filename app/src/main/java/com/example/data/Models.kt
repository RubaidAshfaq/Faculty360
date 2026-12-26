package com.example.data

import androidx.room.Entity
import androidx.room.PrimaryKey

enum class UserRole(val key: String, val displayLabel: String) {
    FACULTY("faculty", "Faculty"),
    ADMIN("admin", "Admin");

    companion object {
        fun fromKey(key: String?): UserRole =
            entries.firstOrNull { it.key.equals(key, ignoreCase = true) } ?: FACULTY
    }
}

enum class ActivityCategory(val label: String, val shortLabel: String) {
    RESEARCH_PAPER("Research Paper", "Research"),
    FDP_WORKSHOP("FDP / Workshop", "FDP"),
    CONFERENCE_SEMINAR("Conference / Seminar", "Seminar"),
    BOOK_CHAPTER("Book / Chapter", "Book"),
    PATENT_AWARD("Patent / Award", "Award"),
    INDUSTRY_INTERFACE("Industry Interface", "Industry"),
    STUDENT_MENTORING("Student Mentoring", "Mentoring"),
    CURRICULUM_DESIGN("Curriculum Design", "Curriculum");

    companion object {
        fun fromName(name: String): ActivityCategory =
            entries.firstOrNull { it.name == name || it.label == name } ?: RESEARCH_PAPER
    }
}

enum class ActivityStatus(val label: String) {
    DRAFT("Draft"),
    PENDING("Pending"),
    APPROVED("Approved"),
    NEEDS_REVISION("Needs Revision");

    companion object {
        fun fromName(name: String): ActivityStatus =
            entries.firstOrNull { it.name == name || it.label == name } ?: PENDING
    }
}

enum class IndexingLevel(val label: String) {
    SCOPUS("Scopus"),
    WEB_OF_SCIENCE("Web of Science"),
    UGC_CARE("UGC-CARE"),
    INTERNATIONAL("International"),
    NATIONAL("National"),
    INTERNAL("Internal");
}

data class FacultyMember(
    val id: String,
    val name: String,
    val designation: String,
    val email: String,
    val specialization: String,
    val colorHex: Long,
    val isAdmin: Boolean = false,
    val photoUrl: String = "",
    val profileUrl: String = "",
) {
    val initials: String
        get() {
            val cleaned = name
                .replace("Prof. (Dr.) ", "")
                .replace("Dr. ", "")
                .replace("Prof. ", "")
                .replace("Ms. ", "")
                .replace("Mr. ", "")
                .trim()
            val parts = cleaned.split(" ").filter { it.isNotBlank() }
            return when {
                parts.size >= 2 -> "${parts.first().first()}${parts.last().first()}".uppercase()
                parts.size == 1 -> parts.first().take(2).uppercase()
                else -> "AS"
            }
        }
}

@Entity(tableName = "activities")
data class ActivityRecord(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val facultyId: String,
    val facultyName: String,
    val facultyDesignation: String,
    val facultyColorHex: Long,
    val title: String,
    val categoryName: String,
    val rolePerformed: String,
    val venueOrJournal: String,
    val academicMonth: String,
    val activityDate: String,
    val indexingLevel: String,
    val description: String,
    val evidenceUri: String? = null,
    val evidenceLabel: String? = null,
    val statusName: String = ActivityStatus.PENDING.name,
    val adminRemarks: String? = null,
    val reviewedBy: String? = null,
    val updatedAtMillis: Long = System.currentTimeMillis(),
) {
    val category: ActivityCategory
        get() = ActivityCategory.fromName(categoryName)

    val status: ActivityStatus
        get() = ActivityStatus.fromName(statusName)
}

data class UserSession(
    val role: UserRole,
    val email: String,
    val facultyId: String,
    val facultyName: String,
    val designation: String,
    val department: String = "Amity School of Communication, Noida",
    val colorHex: Long,
    val photoUrl: String = "",
    val loggedInAtMillis: Long = System.currentTimeMillis(),
)

val ACADEMIC_MONTHS = listOf(
    "All Months",
    "December 2026",
    "November 2026",
    "October 2026",
    "September 2026",
    "August 2026",
)

val SUBMISSION_MONTHS = ACADEMIC_MONTHS.drop(1)

val ROLE_PERFORMED_OPTIONS = listOf(
    "Lead Author",
    "Co-Author",
    "Keynote Speaker",
    "Session Chair",
    "Organizer / Convener",
    "Resource Person",
    "Faculty Mentor",
    "Panelist",
    "Curriculum Lead",
)
