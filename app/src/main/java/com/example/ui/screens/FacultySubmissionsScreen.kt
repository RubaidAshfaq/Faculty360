package com.example.ui.screens

import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Clear
import androidx.compose.material.icons.outlined.Search
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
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
import com.example.data.UserSession
import com.example.ui.components.ActivityDetailSheet
import com.example.ui.components.ActivityRecordCard
import com.example.ui.components.EmptyActivitiesState
import com.example.ui.theme.AscoMonoSmall

@Composable
fun FacultySubmissionsScreen(
    session: UserSession,
    activities: List<ActivityRecord>,
    onEditActivity: (ActivityRecord) -> Unit,
    onDeleteActivity: (Long) -> Unit,
    modifier: Modifier = Modifier,
) {
    var searchQuery by remember { mutableStateOf("") }
    var statusFilter by remember { mutableStateOf<ActivityStatus?>(null) }
    var selectedRecord by remember { mutableStateOf<ActivityRecord?>(null) }

    val filtered = remember(activities, session.facultyId, searchQuery, statusFilter) {
        activities.filter { record ->
            record.facultyId == session.facultyId &&
                (statusFilter == null || record.status == statusFilter) &&
                (searchQuery.isBlank() ||
                    record.title.contains(searchQuery, ignoreCase = true) ||
                    record.venueOrJournal.contains(searchQuery, ignoreCase = true) ||
                    record.category.label.contains(searchQuery, ignoreCase = true))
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
                            text = "My Submissions",
                            style = MaterialTheme.typography.headlineMedium,
                            color = MaterialTheme.colorScheme.onSurface,
                        )
                        Text(
                            text = "Track approval status and reviewer remarks.",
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
                    placeholder = { Text("Search title, journal, or category") },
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
                        .testTag("faculty_submissions_search"),
                )
            }

            item {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .horizontalScroll(rememberScrollState()),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    FilterChip(
                        selected = statusFilter == null,
                        onClick = { statusFilter = null },
                        label = { Text("All") },
                        shape = RoundedCornerShape(999.dp),
                    )
                    ActivityStatus.entries.forEach { status ->
                        FilterChip(
                            selected = statusFilter == status,
                            onClick = { statusFilter = status },
                            label = { Text(status.label) },
                            shape = RoundedCornerShape(999.dp),
                            modifier = Modifier.testTag("status_filter_${status.name.lowercase()}"),
                        )
                    }
                }
            }

            if (filtered.isEmpty()) {
                item {
                    EmptyActivitiesState(modifier = Modifier.padding(top = 12.dp))
                }
            } else {
                items(filtered, key = { it.id }) { record ->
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
