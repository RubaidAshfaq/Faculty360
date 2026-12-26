package com.example.ui

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.example.data.ActivityCategory
import com.example.data.ActivityRecord
import com.example.data.ActivityStatus
import com.example.data.AscoDatabase
import com.example.data.FacultyDirectory
import com.example.data.FacultyMember
import com.example.data.PortalRepository
import com.example.data.SessionStore
import com.example.data.UserRole
import com.example.data.UserSession
import com.example.ui.theme.ThemeMode
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharedFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asSharedFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.onEach
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

data class LoginFormState(
    val selectedRole: UserRole = UserRole.FACULTY,
    val selectedFacultyId: String = FacultyDirectory.defaultFaculty.id,
    val email: String = FacultyDirectory.defaultFaculty.email,
    val password: String = FacultyDirectory.DEMO_PASSWORD,
    val passwordVisible: Boolean = false,
    val showError: Boolean = false,
)

class PortalViewModel(application: Application) : AndroidViewModel(application) {

    private val repository = PortalRepository(
        activityDao = AscoDatabase.getInstance(application).activityDao(),
        sessionStore = SessionStore(application),
    )

    val directory: List<FacultyMember> = repository.directory

    private val _isSessionReady = MutableStateFlow(false)
    val isSessionReady: StateFlow<Boolean> = _isSessionReady.asStateFlow()

    val session: StateFlow<UserSession?> = repository.session
        .onEach { _isSessionReady.value = true }
        .stateIn(
            scope = viewModelScope,
            started = SharingStarted.WhileSubscribed(5000),
            initialValue = null,
        )

    val themeMode: StateFlow<ThemeMode> = repository.themeMode
        .stateIn(
            scope = viewModelScope,
            started = SharingStarted.WhileSubscribed(5000),
            initialValue = ThemeMode.LIGHT,
        )

    val allActivities: StateFlow<List<ActivityRecord>> = repository.allActivities
        .stateIn(
            scope = viewModelScope,
            started = SharingStarted.WhileSubscribed(5000),
            initialValue = emptyList(),
        )

    private val _loginForm = MutableStateFlow(LoginFormState())
    val loginForm: StateFlow<LoginFormState> = _loginForm.asStateFlow()

    private val _editingActivity = MutableStateFlow<ActivityRecord?>(null)
    val editingActivity: StateFlow<ActivityRecord?> = _editingActivity.asStateFlow()

    private val _selectedMonth = MutableStateFlow("All Months")
    val selectedMonth: StateFlow<String> = _selectedMonth.asStateFlow()

    private val _snackbarEvents = MutableSharedFlow<String>(extraBufferCapacity = 4)
    val snackbarEvents: SharedFlow<String> = _snackbarEvents.asSharedFlow()

    init {
        viewModelScope.launch {
            repository.seedIfEmpty()
        }
    }

    fun selectRole(role: UserRole) {
        val defaultUser = if (role == UserRole.FACULTY) {
            FacultyDirectory.defaultFaculty
        } else {
            FacultyDirectory.defaultAdmin
        }
        _loginForm.update {
            it.copy(
                selectedRole = role,
                selectedFacultyId = defaultUser.id,
                email = defaultUser.email,
                showError = false,
            )
        }
    }

    fun updateEmail(email: String) {
        _loginForm.update { it.copy(email = email, showError = false) }
    }

    fun updatePassword(password: String) {
        _loginForm.update { it.copy(password = password, showError = false) }
    }

    fun togglePasswordVisibility() {
        _loginForm.update { it.copy(passwordVisible = !it.passwordVisible) }
    }

    fun fillDemo(role: UserRole, facultyId: String) {
        val member = FacultyDirectory.findById(facultyId)
            ?: if (role == UserRole.ADMIN) FacultyDirectory.defaultAdmin else FacultyDirectory.defaultFaculty
        _loginForm.update {
            it.copy(
                selectedRole = role,
                selectedFacultyId = member.id,
                email = member.email,
                password = FacultyDirectory.DEMO_PASSWORD,
                showError = false,
            )
        }
    }

    fun attemptLogin() {
        val form = _loginForm.value
        val authSession = repository.authenticate(
            email = form.email,
            password = form.password,
            role = form.selectedRole,
        )
        if (authSession == null) {
            _loginForm.update { it.copy(showError = true) }
            return
        }
        viewModelScope.launch {
            repository.saveSession(authSession)
            _selectedMonth.value = "All Months"
            _editingActivity.value = null
            _loginForm.update { it.copy(showError = false) }
        }
    }

    fun logout() {
        viewModelScope.launch {
            repository.clearSession()
            _editingActivity.value = null
            _selectedMonth.value = "All Months"
        }
    }

    fun setSelectedMonth(month: String) {
        _selectedMonth.value = month
    }

    fun startEditing(record: ActivityRecord?) {
        _editingActivity.value = record
    }

    fun saveActivity(
        existingId: Long,
        title: String,
        category: ActivityCategory,
        rolePerformed: String,
        venueOrJournal: String,
        academicMonth: String,
        activityDate: String,
        indexingLevel: String,
        description: String,
        evidenceUri: String?,
        evidenceLabel: String?,
        submitForReview: Boolean,
        onDone: () -> Unit,
    ) {
        val current = session.value ?: return
        val status = if (submitForReview) ActivityStatus.PENDING else ActivityStatus.DRAFT
        val record = ActivityRecord(
            id = existingId,
            facultyId = current.facultyId,
            facultyName = current.facultyName,
            facultyDesignation = current.designation,
            facultyColorHex = current.colorHex,
            title = title.trim(),
            categoryName = category.name,
            rolePerformed = rolePerformed.trim(),
            venueOrJournal = venueOrJournal.trim(),
            academicMonth = academicMonth,
            activityDate = activityDate,
            indexingLevel = indexingLevel,
            description = description.trim(),
            evidenceUri = evidenceUri,
            evidenceLabel = evidenceLabel,
            statusName = status.name,
            adminRemarks = null,
            reviewedBy = null,
            updatedAtMillis = System.currentTimeMillis(),
        )
        viewModelScope.launch {
            repository.saveActivity(record)
            _editingActivity.value = null
            _snackbarEvents.tryEmit(
                if (submitForReview) "Activity submitted for review" else "Saved as draft",
            )
            onDone()
        }
    }

    fun deleteActivity(id: Long) {
        viewModelScope.launch {
            repository.deleteActivity(id)
            _snackbarEvents.tryEmit("Activity removed")
        }
    }

    fun reviewActivity(record: ActivityRecord, newStatus: ActivityStatus, remarks: String?) {
        val adminName = session.value?.facultyName ?: "Dr. Gagan Prakash"
        viewModelScope.launch {
            repository.reviewActivity(
                record = record,
                newStatus = newStatus,
                remarks = remarks,
                reviewerName = adminName,
            )
            val label = when (newStatus) {
                ActivityStatus.APPROVED -> "Activity approved"
                ActivityStatus.NEEDS_REVISION -> "Returned for revision"
                else -> "Status updated"
            }
            _snackbarEvents.tryEmit(label)
        }
    }

    fun toggleQuickTheme() {
        val next = when (themeMode.value) {
            ThemeMode.LIGHT -> ThemeMode.DARK
            ThemeMode.DARK -> ThemeMode.LIGHT
            ThemeMode.SYSTEM -> ThemeMode.DARK
        }
        setThemeMode(next)
    }

    fun setThemeMode(mode: ThemeMode) {
        viewModelScope.launch {
            repository.setThemeMode(mode)
        }
    }

    fun resetDemoData() {
        viewModelScope.launch {
            repository.resetDemoData()
            _snackbarEvents.tryEmit("Sample AY 2026–2027 activities restored")
        }
    }
}
