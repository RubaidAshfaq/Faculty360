package com.example.ui.screens

import androidx.compose.foundation.Canvas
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
import androidx.compose.material.icons.outlined.Groups
import androidx.compose.material.icons.outlined.PendingActions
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
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.dp
import com.example.data.ACADEMIC_MONTHS
import com.example.data.ActivityRecord
import com.example.data.ActivityStatus
import com.example.data.UserSession
import com.example.ui.components.ActivityDetailSheet
import com.example.ui.components.ActivityRecordCard
import com.example.ui.components.AscoTileCard
import com.example.ui.components.DashboardHeroBanner
import com.example.ui.components.EmptyActivitiesState
import com.example.ui.components.KpiMetricCard
import com.example.ui.theme.AscoMonoSmall
import com.example.ui.theme.AscoTheme

@Composable
fun AdminDashboardScreen(
    session: UserSession,
    facultyCount: Int,
    activities: List<ActivityRecord>,
    selectedMonth: String,
    onSelectMonth: (String) -> Unit,
    onOpenReviewQueue: () -> Unit,
    onReviewActivity: (ActivityRecord, ActivityStatus, String?) -> Unit,
    modifier: Modifier = Modifier,
) {
    val sc = AscoTheme.semanticColors
    val cs = MaterialTheme.colorScheme
    var selectedRecord by remember { mutableStateOf<ActivityRecord?>(null) }

    val filtered = remember(activities, selectedMonth) {
        activities.filter { record ->
            record.status != ActivityStatus.DRAFT &&
                (selectedMonth == "All Months" || record.academicMonth == selectedMonth)
        }
    }

    val pendingList = remember(filtered) {
        filtered.filter { it.status == ActivityStatus.PENDING }
    }
    val approvedCount = filtered.count { it.status == ActivityStatus.APPROVED }
    val approvalRate = if (filtered.isNotEmpty()) {
        (approvedCount * 100) / filtered.size
    } else {
        0
    }

    // Monthly bar trend across Oct, Nov, Dec 2026
    val monthSeries = remember(activities) {
        val months = listOf("October 2026" to "Oct '26", "November 2026" to "Nov '26", "December 2026" to "Dec '26")
        months.map { (full, short) ->
            val monthItems = activities.filter { it.academicMonth == full && it.status != ActivityStatus.DRAFT }
            Triple(
                short,
                monthItems.count { it.status == ActivityStatus.APPROVED },
                monthItems.size,
            )
        }
    }

    Box(
        modifier = modifier.fillMaxSize(),
        contentAlignment = Alignment.TopCenter,
    ) {
        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .widthIn(max = 920.dp),
            contentPadding = PaddingValues(start = 16.dp, end = 16.dp, top = 12.dp, bottom = 104.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp),
        ) {
            item {
                DashboardHeroBanner(
                    badgeText = "DIRECTOR · ${session.facultyId}",
                    title = "School Overview",
                    subtitle = "${session.facultyName} · Reviewing AY 2026–2027 submissions",
                    initials = "GP",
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
                            label = "Faculty Directory",
                            value = facultyCount.toString(),
                            subtitle = "ASCO-01 to ASCO-$facultyCount",
                            accentColor = cs.primary,
                            icon = Icons.Outlined.Groups,
                            modifier = Modifier.weight(1f),
                        )
                        KpiMetricCard(
                            label = "Submissions",
                            value = filtered.size.toString(),
                            subtitle = if (selectedMonth == "All Months") "Excluding drafts" else selectedMonth,
                            accentColor = cs.secondary,
                            icon = Icons.Outlined.Assessment,
                            modifier = Modifier.weight(1f),
                        )
                    }
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                    ) {
                        KpiMetricCard(
                            label = "Pending Review",
                            value = pendingList.size.toString(),
                            subtitle = if (pendingList.isNotEmpty()) "Needs action" else "Queue cleared",
                            accentColor = sc.warning,
                            icon = Icons.Outlined.PendingActions,
                            modifier = Modifier.weight(1f),
                        )
                        KpiMetricCard(
                            label = "Approval Rate",
                            value = "$approvalRate%",
                            subtitle = "$approvedCount approved",
                            accentColor = sc.success,
                            icon = Icons.Outlined.CheckCircle,
                            modifier = Modifier.weight(1f),
                        )
                    }
                }
            }

            // Native Compose Canvas Trend Chart
            item {
                AscoTileCard(modifier = Modifier.fillMaxWidth()) {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(16.dp),
                        verticalArrangement = Arrangement.spacedBy(12.dp),
                    ) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Text(
                                text = "Monthly Submission Trend",
                                style = MaterialTheme.typography.titleMedium,
                                color = cs.onSurface,
                            )
                            Text(
                                text = "Total vs Approved",
                                style = AscoMonoSmall,
                                color = cs.onSurfaceVariant,
                            )
                        }

                        val maxTotal = monthSeries.maxOfOrNull { it.third }?.coerceAtLeast(1) ?: 1
                        val primaryColor = cs.primary
                        val approvedColor = sc.success
                        val trackColor = cs.surfaceContainerLow

                        Canvas(
                            modifier = Modifier
                                .fillMaxWidth()
                                .height(132.dp)
                                .padding(horizontal = 8.dp),
                        ) {
                            val groupWidth = size.width / monthSeries.size.coerceAtLeast(1)
                            val barWidth = (groupWidth * 0.24f).coerceAtMost(42.dp.toPx())
                            val gap = 8.dp.toPx()
                            val bottomPad = 6.dp.toPx()
                            val usableHeight = (size.height - bottomPad - 8.dp.toPx()).coerceAtLeast(1f)

                            monthSeries.forEachIndexed { index, (_, approved, total) ->
                                val centerX = groupWidth * index + groupWidth / 2f
                                val totalHeight = (total.toFloat() / maxTotal.toFloat()) * usableHeight
                                val approvedHeight = (approved.toFloat() / maxTotal.toFloat()) * usableHeight

                                // Subtle background tracks
                                drawRoundRect(
                                    color = trackColor,
                                    topLeft = Offset(centerX - barWidth - gap / 2f, 4.dp.toPx()),
                                    size = Size(barWidth, usableHeight),
                                    cornerRadius = CornerRadius(6.dp.toPx(), 6.dp.toPx()),
                                )
                                drawRoundRect(
                                    color = trackColor,
                                    topLeft = Offset(centerX + gap / 2f, 4.dp.toPx()),
                                    size = Size(barWidth, usableHeight),
                                    cornerRadius = CornerRadius(6.dp.toPx(), 6.dp.toPx()),
                                )

                                // Total bar
                                if (total > 0) {
                                    drawRoundRect(
                                        color = primaryColor,
                                        topLeft = Offset(centerX - barWidth - gap / 2f, 4.dp.toPx() + usableHeight - totalHeight),
                                        size = Size(barWidth, totalHeight),
                                        cornerRadius = CornerRadius(6.dp.toPx(), 6.dp.toPx()),
                                    )
                                }

                                // Approved bar
                                if (approved > 0) {
                                    drawRoundRect(
                                        color = approvedColor,
                                        topLeft = Offset(centerX + gap / 2f, 4.dp.toPx() + usableHeight - approvedHeight),
                                        size = Size(barWidth, approvedHeight),
                                        cornerRadius = CornerRadius(6.dp.toPx(), 6.dp.toPx()),
                                    )
                                }
                            }
                        }

                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceAround,
                        ) {
                            monthSeries.forEach { (label, approved, total) ->
                                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                                    Text(
                                        text = label,
                                        style = MaterialTheme.typography.labelMedium,
                                        color = cs.onSurface,
                                    )
                                    Text(
                                        text = "$approved/$total",
                                        style = AscoMonoSmall,
                                        color = cs.onSurfaceVariant,
                                    )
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
                        text = "Awaiting Director Review",
                        style = MaterialTheme.typography.titleLarge,
                        color = cs.onSurface,
                    )
                    TextButton(
                        onClick = onOpenReviewQueue,
                        modifier = Modifier.testTag("admin_open_queue_button"),
                    ) {
                        Text("Full Queue")
                        Spacer(modifier = Modifier.size(4.dp))
                        Icon(
                            imageVector = Icons.AutoMirrored.Rounded.ArrowForward,
                            contentDescription = null,
                            modifier = Modifier.size(16.dp),
                        )
                    }
                }
            }

            if (pendingList.isEmpty()) {
                item {
                    EmptyActivitiesState(
                        message = "All faculty submissions for this period have been reviewed.",
                    )
                }
            } else {
                items(pendingList.take(4), key = { it.id }) { record ->
                    ActivityRecordCard(
                        record = record,
                        showFacultyIdentity = true,
                        onClick = { selectedRecord = record },
                    )
                }
            }
        }
    }

    selectedRecord?.let { record ->
        ActivityDetailSheet(
            record = record,
            isAdmin = true,
            onDismiss = { selectedRecord = null },
            onApprove = { remarks -> onReviewActivity(record, ActivityStatus.APPROVED, remarks) },
            onRequestRevision = { remarks -> onReviewActivity(record, ActivityStatus.NEEDS_REVISION, remarks) },
        )
    }
}
