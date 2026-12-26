package com.example

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.viewModels
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AddCircle
import androidx.compose.material.icons.filled.Dashboard
import androidx.compose.material.icons.filled.FactCheck
import androidx.compose.material.icons.filled.FolderCopy
import androidx.compose.material.icons.filled.Groups
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.outlined.AddCircleOutline
import androidx.compose.material.icons.outlined.Dashboard
import androidx.compose.material.icons.outlined.FactCheck
import androidx.compose.material.icons.outlined.FolderCopy
import androidx.compose.material.icons.outlined.Groups
import androidx.compose.material.icons.outlined.Person
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.School
import androidx.compose.material3.Badge
import androidx.compose.material3.BadgedBox
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.ExtendedFloatingActionButton
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationRail
import androidx.compose.material3.NavigationRailItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import kotlinx.coroutines.launch
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.example.data.ActivityRecord
import com.example.data.ActivityStatus
import com.example.data.FacultyMember
import com.example.data.UserRole
import com.example.data.UserSession
import com.example.ui.PortalViewModel
import com.example.ui.components.ThemeToggleButton
import com.example.ui.screens.AdminDashboardScreen
import com.example.ui.screens.AdminDirectoryScreen
import com.example.ui.screens.AdminReviewQueueScreen
import com.example.ui.screens.FacultyDashboardScreen
import com.example.ui.screens.FacultySubmissionsScreen
import com.example.ui.screens.LogActivityScreen
import com.example.ui.screens.LoginScreen
import com.example.ui.screens.ProfileScreen
import com.example.ui.theme.AscoMonoSmall
import com.example.ui.theme.AscoPortalTheme
import com.example.ui.theme.ThemeMode

private enum class PortalTab(
    val routeId: String,
    val labelRes: Int,
    val selectedIcon: ImageVector,
    val unselectedIcon: ImageVector,
) {
    FACULTY_HOME("faculty_dashboard", R.string.nav_dashboard, Icons.Filled.Dashboard, Icons.Outlined.Dashboard),
    FACULTY_LOG("log_activity", R.string.nav_log_activity, Icons.Filled.AddCircle, Icons.Outlined.AddCircleOutline),
    FACULTY_SUBMISSIONS("faculty_submissions", R.string.nav_submissions, Icons.Filled.FolderCopy, Icons.Outlined.FolderCopy),
    FACULTY_PROFILE("faculty_profile", R.string.nav_profile, Icons.Filled.Person, Icons.Outlined.Person),

    ADMIN_HOME("admin_dashboard", R.string.nav_dashboard, Icons.Filled.Dashboard, Icons.Outlined.Dashboard),
    ADMIN_REVIEWS("admin_reviews", R.string.nav_reviews, Icons.Filled.FactCheck, Icons.Outlined.FactCheck),
    ADMIN_DIRECTORY("admin_directory", R.string.nav_directory, Icons.Filled.Groups, Icons.Outlined.Groups),
    ADMIN_PROFILE("admin_profile", R.string.nav_profile, Icons.Filled.Person, Icons.Outlined.Person),
}

class MainActivity : ComponentActivity() {
    private val viewModel: PortalViewModel by viewModels()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            val isSessionReady by viewModel.isSessionReady.collectAsStateWithLifecycle()
            val session by viewModel.session.collectAsStateWithLifecycle()
            val themeMode by viewModel.themeMode.collectAsStateWithLifecycle()
            val loginForm by viewModel.loginForm.collectAsStateWithLifecycle()
            val activities by viewModel.allActivities.collectAsStateWithLifecycle()
            val selectedMonth by viewModel.selectedMonth.collectAsStateWithLifecycle()
            val editingActivity by viewModel.editingActivity.collectAsStateWithLifecycle()

            AscoPortalTheme(themeMode = themeMode) {
                if (!isSessionReady) {
                    Surface(
                        modifier = Modifier.fillMaxSize(),
                        color = MaterialTheme.colorScheme.background,
                    ) {
                        Box(contentAlignment = Alignment.Center) {
                            CircularProgressIndicator(color = MaterialTheme.colorScheme.primary)
                        }
                    }
                } else {
                    val activeSession = session
                    if (activeSession == null) {
                        LoginScreen(
                            formState = loginForm,
                            directory = viewModel.directory,
                            themeMode = themeMode,
                            onSelectRole = viewModel::selectRole,
                            onEmailChange = viewModel::updateEmail,
                            onPasswordChange = viewModel::updatePassword,
                            onTogglePasswordVisibility = viewModel::togglePasswordVisibility,
                            onFillDemo = viewModel::fillDemo,
                            onSignIn = viewModel::attemptLogin,
                            onToggleTheme = viewModel::toggleQuickTheme,
                        )
                    } else {
                        AuthenticatedPortalShell(
                            session = activeSession,
                            directory = viewModel.directory,
                            activities = activities,
                            selectedMonth = selectedMonth,
                            editingActivity = editingActivity,
                            themeMode = themeMode,
                            snackbarEvents = viewModel.snackbarEvents,
                            onSelectMonth = viewModel::setSelectedMonth,
                            onStartEditing = viewModel::startEditing,
                            onSaveActivity = { id, title, cat, role, venue, month, date, level, desc, uri, label, submit, onDone ->
                                viewModel.saveActivity(
                                    existingId = id,
                                    title = title,
                                    category = cat,
                                    rolePerformed = role,
                                    venueOrJournal = venue,
                                    academicMonth = month,
                                    activityDate = date,
                                    indexingLevel = level,
                                    description = desc,
                                    evidenceUri = uri,
                                    evidenceLabel = label,
                                    submitForReview = submit,
                                    onDone = onDone,
                                )
                            },
                            onDeleteActivity = viewModel::deleteActivity,
                            onReviewActivity = viewModel::reviewActivity,
                            onToggleTheme = viewModel::toggleQuickTheme,
                            onSetThemeMode = viewModel::setThemeMode,
                            onResetDemoData = viewModel::resetDemoData,
                            onSignOut = viewModel::logout,
                        )
                    }
                }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun AuthenticatedPortalShell(
    session: UserSession,
    directory: List<FacultyMember>,
    activities: List<ActivityRecord>,
    selectedMonth: String,
    editingActivity: ActivityRecord?,
    themeMode: ThemeMode,
    snackbarEvents: kotlinx.coroutines.flow.SharedFlow<String>,
    onSelectMonth: (String) -> Unit,
    onStartEditing: (ActivityRecord?) -> Unit,
    onSaveActivity: (
        Long,
        String,
        com.example.data.ActivityCategory,
        String,
        String,
        String,
        String,
        String,
        String,
        String?,
        String?,
        Boolean,
        () -> Unit,
    ) -> Unit,
    onDeleteActivity: (Long) -> Unit,
    onReviewActivity: (ActivityRecord, ActivityStatus, String?) -> Unit,
    onToggleTheme: () -> Unit,
    onSetThemeMode: (ThemeMode) -> Unit,
    onResetDemoData: () -> Unit,
    onSignOut: () -> Unit,
) {
    val tabs = remember(session.role) {
        if (session.role == UserRole.ADMIN) {
            listOf(
                PortalTab.ADMIN_HOME,
                PortalTab.ADMIN_REVIEWS,
                PortalTab.ADMIN_DIRECTORY,
                PortalTab.ADMIN_PROFILE,
            )
        } else {
            listOf(
                PortalTab.FACULTY_HOME,
                PortalTab.FACULTY_LOG,
                PortalTab.FACULTY_SUBMISSIONS,
                PortalTab.FACULTY_PROFILE,
            )
        }
    }

    var currentTab by remember(session.role) { mutableStateOf(tabs.first()) }
    val snackbarHostState = remember { SnackbarHostState() }
    val coroutineScope = rememberCoroutineScope()
    val pendingReviewCount = remember(activities) {
        activities.count { it.status == ActivityStatus.PENDING }
    }

    LaunchedEffect(snackbarEvents) {
        snackbarEvents.collect { message ->
            snackbarHostState.showSnackbar(message)
        }
    }

    BackHandler(enabled = currentTab != tabs.first()) {
        if (currentTab == PortalTab.FACULTY_LOG && editingActivity != null) {
            onStartEditing(null)
        }
        currentTab = tabs.first()
    }

    BoxWithConstraints(modifier = Modifier.fillMaxSize()) {
        val useRail = maxWidth >= 600.dp

        Scaffold(
            modifier = Modifier.fillMaxSize(),
            containerColor = MaterialTheme.colorScheme.background,
            contentWindowInsets = WindowInsets(0, 0, 0, 0),
            snackbarHost = { SnackbarHost(hostState = snackbarHostState) },
            topBar = {
                TopAppBar(
                    colors = TopAppBarDefaults.topAppBarColors(
                        containerColor = MaterialTheme.colorScheme.surfaceContainerLowest,
                    ),
                    title = {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(10.dp),
                        ) {
                            Surface(
                                modifier = Modifier.size(32.dp),
                                shape = RoundedCornerShape(8.dp),
                                color = MaterialTheme.colorScheme.primary,
                                contentColor = MaterialTheme.colorScheme.onPrimary,
                            ) {
                                Box(contentAlignment = Alignment.Center) {
                                    Icon(
                                        imageVector = Icons.Rounded.School,
                                        contentDescription = stringResource(R.string.cd_school_logo),
                                        modifier = Modifier.size(18.dp),
                                    )
                                }
                            }
                            Text(
                                text = stringResource(R.string.app_name),
                                style = MaterialTheme.typography.titleMedium,
                                color = MaterialTheme.colorScheme.onSurface,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis,
                            )
                            Surface(
                                color = MaterialTheme.colorScheme.primaryContainer,
                                contentColor = MaterialTheme.colorScheme.onPrimaryContainer,
                                shape = RoundedCornerShape(999.dp),
                            ) {
                                Text(
                                    text = session.role.displayLabel,
                                    style = AscoMonoSmall,
                                    modifier = Modifier.padding(horizontal = 8.dp, vertical = 2.dp),
                                )
                            }
                        }
                    },
                    actions = {
                        ThemeToggleButton(themeMode = themeMode, onToggle = onToggleTheme)
                    },
                )
            },
            bottomBar = {
                if (!useRail) {
                    NavigationBar(
                        containerColor = MaterialTheme.colorScheme.surfaceContainerLowest,
                    ) {
                        tabs.forEach { tab ->
                            val selected = currentTab == tab
                            NavigationBarItem(
                                selected = selected,
                                onClick = {
                                    if (tab == PortalTab.FACULTY_LOG && currentTab != PortalTab.FACULTY_LOG) {
                                        onStartEditing(null)
                                    }
                                    currentTab = tab
                                },
                                icon = {
                                    if (tab == PortalTab.ADMIN_REVIEWS && pendingReviewCount > 0) {
                                        BadgedBox(
                                            badge = { Badge { Text(pendingReviewCount.toString()) } },
                                        ) {
                                            Icon(
                                                imageVector = if (selected) tab.selectedIcon else tab.unselectedIcon,
                                                contentDescription = stringResource(tab.labelRes),
                                            )
                                        }
                                    } else {
                                        Icon(
                                            imageVector = if (selected) tab.selectedIcon else tab.unselectedIcon,
                                            contentDescription = stringResource(tab.labelRes),
                                        )
                                    }
                                },
                                label = {
                                    Text(
                                        text = stringResource(tab.labelRes),
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis,
                                    )
                                },
                                modifier = Modifier.testTag("nav_${tab.routeId}"),
                            )
                        }
                    }
                }
            },
            floatingActionButton = {
                if (session.role == UserRole.FACULTY && currentTab == PortalTab.FACULTY_HOME) {
                    ExtendedFloatingActionButton(
                        onClick = {
                            onStartEditing(null)
                            currentTab = PortalTab.FACULTY_LOG
                        },
                        containerColor = MaterialTheme.colorScheme.primary,
                        contentColor = MaterialTheme.colorScheme.onPrimary,
                        modifier = Modifier.testTag("fab_log_activity"),
                    ) {
                        Icon(Icons.Rounded.Add, contentDescription = null)
                        Spacer(modifier = Modifier.width(6.dp))
                        Text(stringResource(R.string.nav_log_activity))
                    }
                }
            },
        ) { innerPadding ->
            Row(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(innerPadding),
            ) {
                if (useRail) {
                    NavigationRail(
                        containerColor = MaterialTheme.colorScheme.surfaceContainerLowest,
                        modifier = Modifier.fillMaxHeight(),
                    ) {
                        Spacer(modifier = Modifier.size(12.dp))
                        tabs.forEach { tab ->
                            val selected = currentTab == tab
                            NavigationRailItem(
                                selected = selected,
                                onClick = {
                                    if (tab == PortalTab.FACULTY_LOG && currentTab != PortalTab.FACULTY_LOG) {
                                        onStartEditing(null)
                                    }
                                    currentTab = tab
                                },
                                icon = {
                                    if (tab == PortalTab.ADMIN_REVIEWS && pendingReviewCount > 0) {
                                        BadgedBox(
                                            badge = { Badge { Text(pendingReviewCount.toString()) } },
                                        ) {
                                            Icon(
                                                imageVector = if (selected) tab.selectedIcon else tab.unselectedIcon,
                                                contentDescription = stringResource(tab.labelRes),
                                            )
                                        }
                                    } else {
                                        Icon(
                                            imageVector = if (selected) tab.selectedIcon else tab.unselectedIcon,
                                            contentDescription = stringResource(tab.labelRes),
                                        )
                                    }
                                },
                                label = { Text(stringResource(tab.labelRes)) },
                                modifier = Modifier.testTag("rail_${tab.routeId}"),
                            )
                        }
                    }
                }

                Box(modifier = Modifier.weight(1f)) {
                    when (currentTab) {
                        PortalTab.FACULTY_HOME -> FacultyDashboardScreen(
                            session = session,
                            activities = activities,
                            selectedMonth = selectedMonth,
                            onSelectMonth = onSelectMonth,
                            onViewAllSubmissions = { currentTab = PortalTab.FACULTY_SUBMISSIONS },
                            onEditActivity = { record ->
                                onStartEditing(record)
                                currentTab = PortalTab.FACULTY_LOG
                            },
                            onDeleteActivity = onDeleteActivity,
                        )

                        PortalTab.FACULTY_LOG -> LogActivityScreen(
                            editingRecord = editingActivity,
                            onSave = { id, title, cat, role, venue, month, date, level, desc, uri, label, submit ->
                                onSaveActivity(id, title, cat, role, venue, month, date, level, desc, uri, label, submit) {
                                    currentTab = PortalTab.FACULTY_SUBMISSIONS
                                }
                            },
                            onCancelEdit = {
                                onStartEditing(null)
                                currentTab = PortalTab.FACULTY_SUBMISSIONS
                            },
                        )

                        PortalTab.FACULTY_SUBMISSIONS -> FacultySubmissionsScreen(
                            session = session,
                            activities = activities,
                            onEditActivity = { record ->
                                onStartEditing(record)
                                currentTab = PortalTab.FACULTY_LOG
                            },
                            onDeleteActivity = onDeleteActivity,
                        )

                        PortalTab.FACULTY_PROFILE, PortalTab.ADMIN_PROFILE -> ProfileScreen(
                            session = session,
                            activities = activities,
                            themeMode = themeMode,
                            onSetThemeMode = onSetThemeMode,
                            onResetDemoData = onResetDemoData,
                            onCopyReport = { msg ->
                                coroutineScope.launch {
                                    snackbarHostState.showSnackbar(msg)
                                }
                            },
                            onSignOut = onSignOut,
                        )

                        PortalTab.ADMIN_HOME -> AdminDashboardScreen(
                            session = session,
                            facultyCount = directory.size,
                            activities = activities,
                            selectedMonth = selectedMonth,
                            onSelectMonth = onSelectMonth,
                            onOpenReviewQueue = { currentTab = PortalTab.ADMIN_REVIEWS },
                            onReviewActivity = onReviewActivity,
                        )

                        PortalTab.ADMIN_REVIEWS -> AdminReviewQueueScreen(
                            activities = activities,
                            onReviewActivity = onReviewActivity,
                        )

                        PortalTab.ADMIN_DIRECTORY -> AdminDirectoryScreen(
                            directory = directory,
                            activities = activities,
                            onReviewActivity = onReviewActivity,
                        )
                    }
                }
            }
        }
    }
}
