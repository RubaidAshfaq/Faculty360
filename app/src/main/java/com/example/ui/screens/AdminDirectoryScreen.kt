package com.example.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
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
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import coil.compose.AsyncImage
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

    val designations = listOf(
        "All",
        "Professor & Director",
        "Professor",
        "Associate Professor",
        "Assistant Professor-III",
        "Assistant Professor-II",
        "Assistant Professor-I",
    )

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

    val rows = remember(filtered) { filtered.chunked(2) }

    Box(
        modifier = modifier.fillMaxSize(),
        contentAlignment = Alignment.TopCenter,
    ) {
        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .widthIn(max = 960.dp),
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
                            text = "Faculty Directory",
                            style = MaterialTheme.typography.headlineMedium,
                            color = MaterialTheme.colorScheme.onSurface,
                        )
                        Text(
                            text = "Official ASCO Noida · ${directory.size} Faculty Members",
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
                    placeholder = { Text("Search name, ID, email, or research area") },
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

            items(rows) { pair ->
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                ) {
                    pair.forEach { member ->
                        val submissionCount = countsByFaculty[member.id] ?: 0
                        FacultyPhotoTileCard(
                            member = member,
                            submissionCount = submissionCount,
                            onClick = { selectedFaculty = member },
                            modifier = Modifier
                                .weight(1f)
                                .testTag("directory_card_${member.id}"),
                        )
                    }
                    if (pair.size == 1) {
                        Spacer(modifier = Modifier.weight(1f))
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

@Composable
private fun FacultyPhotoTileCard(
    member: FacultyMember,
    submissionCount: Int,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val accent = Color(member.colorHex)
    AscoTileCard(
        modifier = modifier,
        onClick = onClick,
    ) {
        Column(modifier = Modifier.fillMaxWidth()) {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .aspectRatio(1f)
                    .background(accent.copy(alpha = 0.14f)),
                contentAlignment = Alignment.Center,
            ) {
                Text(
                    text = member.initials,
                    style = MaterialTheme.typography.headlineMedium.copy(fontWeight = FontWeight.Bold),
                    color = accent,
                )
                if (member.photoUrl.isNotBlank()) {
                    AsyncImage(
                        model = member.photoUrl,
                        contentDescription = member.name,
                        contentScale = ContentScale.Crop,
                        alignment = Alignment.TopCenter,
                        modifier = Modifier.fillMaxSize(),
                    )
                }
                Row(
                    modifier = Modifier
                        .align(Alignment.TopCenter)
                        .fillMaxWidth()
                        .padding(8.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                ) {
                    Surface(
                        color = Color(0xCC111113),
                        shape = RoundedCornerShape(999.dp),
                    ) {
                        Text(
                            text = member.id,
                            style = AscoMonoSmall,
                            color = Color.White,
                            modifier = Modifier.padding(horizontal = 7.dp, vertical = 2.dp),
                        )
                    }
                    Surface(
                        color = if (submissionCount > 0) MaterialTheme.colorScheme.primary else Color(0xCC111113),
                        shape = RoundedCornerShape(999.dp),
                    ) {
                        Text(
                            text = "$submissionCount",
                            style = AscoMonoSmall,
                            color = if (submissionCount > 0) MaterialTheme.colorScheme.onPrimary else Color.White,
                            modifier = Modifier.padding(horizontal = 7.dp, vertical = 2.dp),
                        )
                    }
                }
            }
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(12.dp),
                verticalArrangement = Arrangement.spacedBy(3.dp),
            ) {
                Text(
                    text = member.name,
                    style = MaterialTheme.typography.titleSmall,
                    color = MaterialTheme.colorScheme.onSurface,
                    maxLines = 2,
                    minLines = 2,
                    overflow = TextOverflow.Ellipsis,
                )
                Text(
                    text = member.designation,
                    style = MaterialTheme.typography.labelSmall,
                    color = MaterialTheme.colorScheme.primary,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                )
                Text(
                    text = member.specialization,
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis,
                )
            }
        }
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
                    size = 52.dp,
                    photoUrl = member.photoUrl,
                    contentDescription = member.name,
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
                        maxLines = 2,
                        overflow = TextOverflow.Ellipsis,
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
