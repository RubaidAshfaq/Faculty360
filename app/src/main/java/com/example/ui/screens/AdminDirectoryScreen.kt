package com.example.ui.screens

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
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Clear
import androidx.compose.material.icons.outlined.Search
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.example.data.ActivityRecord
import com.example.data.ActivityStatus
import com.example.data.FacultyMember
import com.example.ui.components.ActivityDetailSheet
import com.example.ui.components.ActivityRecordCard
import com.example.ui.components.AscoTileCard
import com.example.ui.components.EmptyActivitiesState
import com.example.ui.components.FacultyAvatar
import com.example.ui.theme.AscoMonoSmall

@Composable
fun AdminDirectoryScreen(
    directory: List<FacultyMember>,
    activities: List<ActivityRecord>,
    onReviewActivity: (ActivityRecord, ActivityStatus, String?) -> Unit,
    modifier: Modifier = Modifier,
) {
    var searchQuery by remember { mutableStateOf("") }
    var designationFilter by remember { mutableStateOf("All") }
    var selectedFaculty by remember { mutableStateOf<FacultyMember?>(null) }
    var selectedRecord by remember { mutableStateOf<ActivityRecord?>(null) }

    val designations = listOf("All", "Director", "Professor", "Associate Prof.", "Assistant Prof.")

    val filtered = remember(directory, searchQuery, designationFilter) {
        directory.filter { member ->
            (designationFilter == "All" || member.designation == designationFilter) &&
                (searchQuery.isBlank() ||
                    member.name.contains(searchQuery, ignoreCase = true) ||
                    member.email.contains(searchQuery, ignoreCase = true) ||
                    member.id.contains(searchQuery, ignoreCase = true) ||
                    member.specialization.contains(searchQuery, ignoreCase = true))
        }
    }

    val countsByFaculty = remember(activities) {
        activities
            .filter { it.status != ActivityStatus.DRAFT }
            .groupingBy { it.facultyId }
            .eachCount()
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
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            item {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.Bottom,
                ) {
                    Column {
                        Text(
                            text = "Faculty Directory",
                            style = MaterialTheme.typography.headlineMedium,
                            color = MaterialTheme.colorScheme.onSurface,
                        )
                        Text(
                            text = "Amity School of Communication · ${directory.size} Members",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                    Text(
                        text = "${filtered.size} shown",
                        style = AscoMonoSmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
            }

            item {
                OutlinedTextField(
                    value = searchQuery,
                    onValueChange = { searchQuery = it },
                    placeholder = { Text("Search name, ID, email, or specialization") },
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
                        .testTag("directory_search_input"),
                )
            }

            item {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .horizontalScroll(rememberScrollState()),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    designations.forEach { designation ->
                        FilterChip(
                            selected = designationFilter == designation,
                            onClick = { designationFilter = designation },
                            label = { Text(designation) },
                            shape = RoundedCornerShape(999.dp),
                        )
                    }
                }
            }

            items(filtered, key = { it.id }) { member ->
                val submissionCount = countsByFaculty[member.id] ?: 0
                AscoTileCard(
                    modifier = Modifier
                        .fillMaxWidth()
                        .testTag("directory_card_${member.id}"),
                    onClick = { selectedFaculty = member },
                ) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(14.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(12.dp),
                    ) {
                        FacultyAvatar(
                            initials = member.initials,
                            colorHex = member.colorHex,
                            size = 44.dp,
                        )
                        Column(modifier = Modifier.weight(1f)) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(6.dp),
                            ) {
                                Text(
                                    text = member.name,
                                    style = MaterialTheme.typography.titleSmall,
                                    color = MaterialTheme.colorScheme.onSurface,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis,
                                )
                                Text(
                                    text = member.id,
                                    style = AscoMonoSmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                                )
                            }
                            Text(
                                text = "${member.designation} · ${member.specialization}",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis,
                            )
                            Text(
                                text = member.email,
                                style = AscoMonoSmall,
                                color = MaterialTheme.colorScheme.primary,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis,
                            )
                        }
                        Surface(
                            color = if (submissionCount > 0) {
                                MaterialTheme.colorScheme.primaryContainer
                            } else {
                                MaterialTheme.colorScheme.surfaceContainerLow
                            },
                            shape = RoundedCornerShape(999.dp),
                        ) {
                            Text(
                                text = "$submissionCount",
                                style = AscoMonoSmall,
                                color = if (submissionCount > 0) {
                                    MaterialTheme.colorScheme.onPrimaryContainer
                                } else {
                                    MaterialTheme.colorScheme.onSurfaceVariant
                                },
                                modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp),
                            )
                        }
                    }
                }
            }
        }
    }

    selectedFaculty?.let { member ->
        FacultyActivitiesSheet(
            member = member,
            records = activities.filter { it.facultyId == member.id && it.status != ActivityStatus.DRAFT },
            onDismiss = { selectedFaculty = null },
            onSelectRecord = { record ->
                selectedFaculty = null
                selectedRecord = record
            },
        )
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

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun FacultyActivitiesSheet(
    member: FacultyMember,
    records: List<ActivityRecord>,
    onDismiss: () -> Unit,
    onSelectRecord: (ActivityRecord) -> Unit,
) {
    ModalBottomSheet(
        onDismissRequest = onDismiss,
        sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true),
        containerColor = MaterialTheme.colorScheme.surfaceContainerLowest,
        shape = RoundedCornerShape(topStart = 20.dp, topEnd = 20.dp),
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .heightIn(max = 560.dp)
                .padding(horizontal = 20.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                FacultyAvatar(
                    initials = member.initials,
                    colorHex = member.colorHex,
                    size = 48.dp,
                )
                Column {
                    Text(
                        text = member.name,
                        style = MaterialTheme.typography.titleLarge,
                        color = MaterialTheme.colorScheme.onSurface,
                    )
                    Text(
                        text = "${member.id} · ${member.designation}",
                        style = AscoMonoSmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                    Text(
                        text = member.specialization,
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.primary,
                    )
                }
            }

            if (records.isEmpty()) {
                EmptyActivitiesState(
                    message = "No submitted activities logged yet for ${member.name}.",
                )
                Spacer(modifier = Modifier.height(24.dp))
            } else {
                LazyColumn(
                    verticalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    items(records, key = { it.id }) { record ->
                        ActivityRecordCard(
                            record = record,
                            showFacultyIdentity = false,
                            onClick = { onSelectRecord(record) },
                        )
                    }
                    item { Spacer(modifier = Modifier.height(28.dp)) }
                }
            }
        }
    }
}
