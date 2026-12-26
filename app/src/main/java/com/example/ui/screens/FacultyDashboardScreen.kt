package com.example.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowForward
import androidx.compose.material.icons.outlined.Assessment
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material.icons.outlined.PendingActions
import androidx.compose.material.icons.outlined.WarningAmber
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.dp
import com.example.data.ACADEMIC_MONTHS
import com.example.data.ActivityCategory
import com.example.data.ActivityRecord
import com.example.data.ActivityStatus
import com.example.data.UserSession
import com.example.ui.components.ActivityDetailSheet
import com.example.ui.components.ActivityRecordCard
import com.example.ui.components.AscoTileCard
import com.example.ui.components.DashboardHeroBanner
import com.example.ui.components.EmptyActivitiesState
import com.example.ui.components.KpiMetricCard
import com.example.ui.components.categoryTintColor
import com.example.ui.theme.AscoMonoSmall
import com.example.ui.theme.AscoTheme

@Composable
fun FacultyDashboardScreen(
    session: UserSession,
    activities: List<ActivityRecord>,
    selectedMonth: String,
    onSelectMonth: (String) -> Unit,
    onViewAllSubmissions: () -> Unit,
    onEditActivity: (ActivityRecord) -> Unit,
    onDeleteActivity: (Long) -> Unit,
    modifier: Modifier = Modifier,
) {
    val sc = AscoTheme.semanticColors
    var selectedRecord by remember { mutableStateOf<ActivityRecord?>(null) }

    val myActivities = remember(activities, session.facultyId, selectedMonth) {
        activities.filter { record ->
            record.facultyId == session.facultyId &&
                (selectedMonth == "All Months" || record.academicMonth == selectedMonth)
        }
    }

    val totalCount = myActivities.size
    val approvedCount = myActivities.count { it.status == ActivityStatus.APPROVED }
    val pendingCount = myActivities.count { it.status == ActivityStatus.PENDING }
    val revisionCount = myActivities.count { it.status == ActivityStatus.NEEDS_REVISION }

    val categoryCounts = remember(myActivities) {
        ActivityCategory.entries
            .map { cat -> cat to myActivities.count { it.category == cat } }
            .filter { it.second > 0 }
            .sortedByDescending { it.second }
    }

    val initials = remember(session.facultyName) {
        session.facultyName
            .replace("Dr. ", "")
            .replace("Prof. ", "")
            .replace("Ms. ", "")
            .replace("Mr. ", "")
            .trim()
            .split(" ")
            .filter { it.isNotBlank() }
            .let { parts ->
                if (parts.size >= 2) "${parts.first().first()}${parts.last().first()}".uppercase()
                else parts.firstOrNull()?.take(2)?.uppercase() ?: "AS"
            }
    }

    Box(
        modifier = modifier.fillMaxSize(),
        contentAlignment = Alignment.TopCenter,
    ) {
        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .widthIn(max = 880.dp),
            contentPadding = PaddingValues(start = 16.dp, end = 16.dp, top = 12.dp, bottom = 104.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp),
        ) {
            item {
                DashboardHeroBanner(
                    badgeText = "${session.facultyId} · AY 2026–2027",
                    title = session.facultyName,
                    subtitle = "${session.designation} · ${session.department}",
                    initials = initials,
                    accentColorHex = session.colorHex,
                    photoUrl = session.photoUrl,
                )
            }

            item {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .horizontalScroll(rememberScrollState()),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    ACADEMIC_MONTHS.forEach { month ->
                        FilterChip(
                            selected = selectedMonth == month,
                            onClick = { onSelectMonth(month) },
                            label = {
                                Text(
                                    text = month.replace(" 2026", " '26"),
                                    style = MaterialTheme.typography.labelMedium,
                                )
                            },
                            shape = RoundedCornerShape(999.dp),
                            modifier = Modifier.testTag("faculty_month_chip_$month"),
                        )
                    }
                }
            }

            item {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                    ) {
                        KpiMetricCard(
                            label = "Logged Activities",
                            value = totalCount.toString(),
                            subtitle = if (selectedMonth == "All Months") "AY 2026–2027 total" else selectedMonth,
                            accentColor = MaterialTheme.colorScheme.primary,
                            icon = Icons.Outlined.Assessment,
                            modifier = Modifier.weight(1f),
                        )
                        KpiMetricCard(
                            label = "Approved",
                            value = approvedCount.toString(),
                            subtitle = "Verified by Director",
                            accentColor = sc.success,
                            icon = Icons.Outlined.CheckCircle,
                            modifier = Modifier.weight(1f),
                        )
                    }
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                    ) {
                        KpiMetricCard(
                            label = "Pending Review",
                            value = pendingCount.toString(),
                            subtitle = "Awaiting sign-off",
                            accentColor = sc.warning,
                            icon = Icons.Outlined.PendingActions,
                            modifier = Modifier.weight(1f),
                        )
                        KpiMetricCard(
                            label = "Needs Revision",
                            value = revisionCount.toString(),
                            subtitle = if (revisionCount > 0) "Action requested" else "All clear",
                            accentColor = if (revisionCount > 0) MaterialTheme.colorScheme.error else sc.info,
                            icon = Icons.Outlined.WarningAmber,
                            modifier = Modifier.weight(1f),
                        )
                    }
                }
            }

            if (categoryCounts.isNotEmpty()) {
                item {
                    AscoTileCard(modifier = Modifier.fillMaxWidth()) {
                        Column(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(16.dp),
                            verticalArrangement = Arrangement.spacedBy(12.dp),
                        ) {
                            Text(
                                text = "Activity Mix by Category",
                                style = MaterialTheme.typography.titleMedium,
                                color = MaterialTheme.colorScheme.onSurface,
                            )
                            val maxVal = categoryCounts.maxOf { it.second }.coerceAtLeast(1)
                            categoryCounts.forEach { (cat, count) ->
                                val barColor = categoryTintColor(cat)
                                val fraction = count.toFloat() / maxVal.toFloat()
                                Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                    Row(
                                        modifier = Modifier.fillMaxWidth(),
                                        horizontalArrangement = Arrangement.SpaceBetween,
                                    ) {
                                        Text(
                                            text = cat.label,
                                            style = MaterialTheme.typography.bodySmall,
                                            color = MaterialTheme.colorScheme.onSurface,
                                        )
                                        Text(
                                            text = count.toString(),
                                            style = AscoMonoSmall,
                                            color = barColor,
                                        )
                                    }
                                    Box(
                                        modifier = Modifier
                                            .fillMaxWidth()
                                            .height(8.dp)
                                            .clip(RoundedCornerShape(999.dp))
                                            .background(MaterialTheme.colorScheme.surfaceContainerLow),
                                    ) {
                                        Box(
                                            modifier = Modifier
                                                .fillMaxWidth(fraction)
                                                .height(8.dp)
                                                .clip(RoundedCornerShape(999.dp))
                                                .background(barColor),
                                        )
                                    }
                                }
                            }
                        }
                    }
                }
            }

            item {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(
                        text = "Recent Submissions",
                        style = MaterialTheme.typography.titleLarge,
                        color = MaterialTheme.colorScheme.onSurface,
                    )
                    TextButton(
                        onClick = onViewAllSubmissions,
                        modifier = Modifier.testTag("faculty_view_all_button"),
                    ) {
                        Text("View All")
                        Spacer(modifier = Modifier.size(4.dp))
                        Icon(
                            imageVector = Icons.AutoMirrored.Rounded.ArrowForward,
                            contentDescription = null,
                            modifier = Modifier.size(16.dp),
                        )
                    }
                }
            }

            if (myActivities.isEmpty()) {
                item {
                    EmptyActivitiesState(
                        message = "No submissions logged for this period yet. Tap Log Activity below to record a publication, workshop, or mentoring outcome.",
                    )
                }
            } else {
                items(myActivities.take(5), key = { it.id }) { record ->
                    ActivityRecordCard(
                        record = record,
                        showFacultyIdentity = false,
                        onClick = { selectedRecord = record },
                    )
                }
            }
        }
    }

    selectedRecord?.let { record ->
        ActivityDetailSheet(
            record = record,
            isAdmin = false,
            onDismiss = { selectedRecord = null },
            onEdit = { onEditActivity(record) },
            onDelete = { onDeleteActivity(record.id) },
        )
    }
}
