package com.example.data

import com.example.ui.theme.ThemeMode
import kotlinx.coroutines.flow.Flow

class PortalRepository(
    private val activityDao: ActivityDao,
    private val sessionStore: SessionStore,
) {
    val allActivities: Flow<List<ActivityRecord>> = activityDao.observeAllActivities()
    val session: Flow<UserSession?> = sessionStore.sessionFlow
    val themeMode: Flow<ThemeMode> = sessionStore.themeModeFlow
    val directory: List<FacultyMember> = FacultyDirectory.members

    suspend fun seedIfEmpty() {
        if (activityDao.getCount() == 0) {
            activityDao.insertAll(FacultyDirectory.initialSeedActivities())
        }
    }

    suspend fun resetDemoData() {
        activityDao.clearAll()
        activityDao.insertAll(FacultyDirectory.initialSeedActivities())
    }

    suspend fun saveActivity(record: ActivityRecord): Long {
        val updated = record.copy(updatedAtMillis = System.currentTimeMillis())
        return if (record.id == 0L) {
            activityDao.insert(updated)
        } else {
            activityDao.update(updated)
            record.id
        }
    }

    suspend fun deleteActivity(id: Long) {
        activityDao.deleteById(id)
    }

    suspend fun reviewActivity(
        record: ActivityRecord,
        newStatus: ActivityStatus,
        remarks: String?,
        reviewerName: String,
    ) {
        activityDao.update(
            record.copy(
                statusName = newStatus.name,
                adminRemarks = remarks?.takeIf { it.isNotBlank() },
                reviewedBy = reviewerName,
                updatedAtMillis = System.currentTimeMillis(),
            ),
        )
    }

    suspend fun saveSession(session: UserSession) {
        sessionStore.saveSession(session)
    }

    suspend fun clearSession() {
        sessionStore.clearSession()
    }

    suspend fun setThemeMode(mode: ThemeMode) {
        sessionStore.setThemeMode(mode)
    }

    fun authenticate(email: String, password: String, role: UserRole): UserSession? {
        val trimmedEmail = email.trim().lowercase()
        val trimmedPassword = password.trim()
        if (trimmedEmail.isEmpty() || !trimmedEmail.endsWith("@amity.edu")) return null
        if (trimmedPassword != FacultyDirectory.DEMO_PASSWORD) return null

        val match = FacultyDirectory.findByEmail(trimmedEmail)
        if (role == UserRole.ADMIN) {
            val admin = match?.takeIf { it.isAdmin }
                ?: if (trimmedEmail == "director.asco@amity.edu" || trimmedEmail == "admin@amity.edu") {
                    FacultyDirectory.defaultAdmin
                } else {
                    return null
                }
            return UserSession(
                role = UserRole.ADMIN,
                email = admin.email,
                facultyId = admin.id,
                facultyName = admin.name,
                designation = admin.designation,
                colorHex = admin.colorHex,
                photoUrl = admin.photoUrl,
            )
        } else {
            val faculty = match ?: return null
            return UserSession(
                role = UserRole.FACULTY,
                email = faculty.email,
                facultyId = faculty.id,
                facultyName = faculty.name,
                designation = faculty.designation,
                colorHex = faculty.colorHex,
                photoUrl = faculty.photoUrl,
            )
        }
    }
}
