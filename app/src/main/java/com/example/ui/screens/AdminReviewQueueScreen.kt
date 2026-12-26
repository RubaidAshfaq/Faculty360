package com.example.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material.icons.outlined.Clear
import androidx.compose.material.icons.outlined.Search
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.dp
import com.example.data.ActivityRecord
import com.example.data.ActivityStatus
import com.example.ui.components.ActivityDetailSheet
import com.example.ui.components.ActivityRecordCard
import com.example.ui.components.EmptyActivitiesState
import com.example.ui.theme.AscoMonoSmall

@Composable
fun AdminReviewQueueScreen(
    activities: List<ActivityRecord>,
    onReviewActivity: (ActivityRecord, ActivityStatus, String?) -> Unit,
    modifier: Modifier = Modifier,
) {
    var searchQuery by remember { mutableStateOf("") }
    var statusFilter by remember { mutableStateOf<ActivityStatus?>(ActivityStatus.PENDING) }
    var selectedRecord by remember { mutableStateOf<ActivityRecord?>(null) }

    val submittedOnly = remember(activities) {
        activities.filter { it.status != ActivityStatus.DRAFT }
    }

    val filtered = remember(submittedOnly, searchQuery, statusFilter) {
        submittedOnly.filter { record ->
            (statusFilter == null || record.status == statusFilter) &&
                (searchQuery.isBlank() ||
                    record.title.contains(searchQuery, ignoreCase = true) ||
                    record.facultyName.contains(searchQuery, ignoreCase = true) ||
                    record.facultyId.contains(searchQuery, ignoreCase = true) ||
                    record.category.label.contains(searchQuery, ignoreCase = true))
        }
    }

    val filterOptions = listOf(
        ActivityStatus.PENDING to "Pending",
        ActivityStatus.NEEDS_REVISION to "Revisions",
        ActivityStatus.APPROVED to "Approved",
        null to "All",
    )

    Box(
        modifier = modifier.fillMaxSize(),
        contentAlignment = Alignment.TopCenter,
    ) {
        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .widthIn(max = 920.dp),
            contentPadding = PaddingValues(start = 16.dp, end = 16.dp, top = 12.dp, bottom = 104.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            item {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.Bottom,
                ) {
                    Column {
                        Text(
                            text = "Review Queue",
                            style = MaterialTheme.typography.headlineMedium,
                            color = MaterialTheme.colorScheme.onSurface,
                        )
                        Text(
                            text = "Approve verified entries or request revisions with remarks.",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                    Text(
                        text = "${filtered.size} items",
                        style = AscoMonoSmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
            }

            item {
                OutlinedTextField(
                    value = searchQuery,
                    onValueChange = { searchQuery = it },
                    placeholder = { Text("Search faculty, ID, title, or category") },
                    leadingIcon = { Icon(Icons.Outlined.Search, contentDescription = null) },
                    trailingIcon = {
                        if (searchQuery.isNotEmpty()) {
                            IconButton(onClick = { searchQuery = "" }) {
                                Icon(Icons.Outlined.Clear, contentDescription = "Clear search")
                            }
                        }
                    },
                    singleLine = true,
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier
                        .fillMaxWidth()
                        .testTag("admin_review_search"),
                )
            }

            item {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .horizontalScroll(rememberScrollState()),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    filterOptions.forEach { (status, label) ->
                        val count = if (status == null) {
                            submittedOnly.size
                        } else {
                            submittedOnly.count { it.status == status }
                        }
                        FilterChip(
                            selected = statusFilter == status,
                            onClick = { statusFilter = status },
                            label = { Text("$label ($count)") },
                            shape = RoundedCornerShape(999.dp),
                            modifier = Modifier.testTag("admin_filter_${label.lowercase()}"),
                        )
                    }
                }
            }

            if (filtered.isEmpty()) {
                item {
                    EmptyActivitiesState(
                        message = "No submissions match your current review filter.",
                        modifier = Modifier.padding(top = 12.dp),
                    )
                }
            } else {
                items(filtered, key = { it.id }) { record ->
                    ActivityRecordCard(
                        record = record,
                        showFacultyIdentity = true,
                        onClick = { selectedRecord = record },
                        trailingAction = if (record.status == ActivityStatus.PENDING) {
                            {
                                Row(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .padding(top = 4.dp),
                                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                                ) {
                                    OutlinedButton(
                                        onClick = { selectedRecord = record },
                                        shape = RoundedCornerShape(10.dp),
                                        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
                                        modifier = Modifier.weight(1f),
                                    ) {
                                        Text("Review Notes", maxLines = 1)
                                    }
                                    Button(
                                        onClick = {
                                            onReviewActivity(
                                                record,
                                                ActivityStatus.APPROVED,
                                                "Approved via Director quick review.",
                                            )
                                        },
                                        shape = RoundedCornerShape(10.dp),
                                        colors = ButtonDefaults.buttonColors(
                                            containerColor = MaterialTheme.colorScheme.primary,
                                        ),
                                        modifier = Modifier
                                            .weight(1f)
                                            .testTag("quick_approve_${record.id}"),
                                    ) {
                                        Icon(
                                            Icons.Outlined.CheckCircle,
                                            contentDescription = null,
                                            modifier = Modifier.size(16.dp),
                                        )
                                        Spacer(modifier = Modifier.width(6.dp))
                                        Text("Approve", maxLines = 1)
                                    }
                                }
                            }
                        } else {
                            null
                        },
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
