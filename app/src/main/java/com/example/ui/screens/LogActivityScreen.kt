package com.example.ui.screens

import android.content.Intent
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.AddPhotoAlternate
import androidx.compose.material.icons.outlined.CalendarToday
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.Save
import androidx.compose.material.icons.outlined.Send
import androidx.compose.material3.Button
import androidx.compose.material3.DatePicker
import androidx.compose.material3.DatePickerDialog
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.rememberDatePickerState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import coil.compose.AsyncImage
import com.example.R
import com.example.data.ActivityCategory
import com.example.data.ActivityRecord
import com.example.data.IndexingLevel
import com.example.data.ROLE_PERFORMED_OPTIONS
import com.example.data.SUBMISSION_MONTHS
import com.example.ui.components.AscoTileCard
import com.example.ui.theme.AscoMonoSmall
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

@OptIn(ExperimentalMaterial3Api::class, ExperimentalLayoutApi::class)
@Composable
fun LogActivityScreen(
    editingRecord: ActivityRecord?,
    onSave: (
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
    ) -> Unit,
    onCancelEdit: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val context = LocalContext.current

    var title by remember(editingRecord?.id) { mutableStateOf(editingRecord?.title ?: "") }
    var category by remember(editingRecord?.id) {
        mutableStateOf(editingRecord?.category ?: ActivityCategory.RESEARCH_PAPER)
    }
    var rolePerformed by remember(editingRecord?.id) {
        mutableStateOf(editingRecord?.rolePerformed ?: ROLE_PERFORMED_OPTIONS.first())
    }
    var venue by remember(editingRecord?.id) { mutableStateOf(editingRecord?.venueOrJournal ?: "") }
    var academicMonth by remember(editingRecord?.id) {
        mutableStateOf(editingRecord?.academicMonth ?: SUBMISSION_MONTHS.first())
    }
    var activityDate by remember(editingRecord?.id) {
        mutableStateOf(
            editingRecord?.activityDate
                ?: SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date()),
        )
    }
    var indexingLevel by remember(editingRecord?.id) {
        mutableStateOf(editingRecord?.indexingLevel ?: IndexingLevel.SCOPUS.label)
    }
    var description by remember(editingRecord?.id) { mutableStateOf(editingRecord?.description ?: "") }
    var evidenceUri by remember(editingRecord?.id) { mutableStateOf(editingRecord?.evidenceUri) }
    var evidenceLabel by remember(editingRecord?.id) { mutableStateOf(editingRecord?.evidenceLabel) }
    var validationError by remember { mutableStateOf<String?>(null) }
    var showDatePicker by remember { mutableStateOf(false) }

    val photoPickerLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.PickVisualMedia(),
    ) { uri ->
        if (uri != null) {
            try {
                context.contentResolver.takePersistableUriPermission(
                    uri,
                    Intent.FLAG_GRANT_READ_URI_PERMISSION,
                )
            } catch (_: SecurityException) {
                // Some Photo Picker URIs grant temporary read access only.
            }
            evidenceUri = uri.toString()
            evidenceLabel = uri.lastPathSegment?.substringAfterLast('/') ?: "Evidence_Photo.jpg"
        }
    }

    fun validateAndSave(submit: Boolean) {
        if (title.isBlank() || venue.isBlank() || description.isBlank()) {
            validationError = "Please complete Title, Venue / Journal, and Summary before saving."
            return
        }
        validationError = null
        onSave(
            editingRecord?.id ?: 0L,
            title,
            category,
            rolePerformed,
            venue,
            academicMonth,
            activityDate,
            indexingLevel,
            description,
            evidenceUri,
            evidenceLabel,
            submit,
        )
    }

    Box(
        modifier = modifier.fillMaxSize(),
        contentAlignment = Alignment.TopCenter,
    ) {
        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .widthIn(max = 760.dp),
            contentPadding = PaddingValues(start = 16.dp, end = 16.dp, top = 12.dp, bottom = 104.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp),
        ) {
            item {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = if (editingRecord != null) "Edit Activity Submission" else "Log Academic Activity",
                            style = MaterialTheme.typography.headlineMedium,
                            color = MaterialTheme.colorScheme.onSurface,
                        )
                        Text(
                            text = "Record publications, FDPs, seminars, or mentoring with optional evidence.",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                    if (editingRecord != null) {
                        TextButton(onClick = onCancelEdit) {
                            Text("Cancel")
                        }
                    }
                }
            }

            if (validationError != null) {
                item {
                    Surface(
                        color = MaterialTheme.colorScheme.errorContainer,
                        contentColor = MaterialTheme.colorScheme.onErrorContainer,
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.fillMaxWidth(),
                    ) {
                        Text(
                            text = validationError!!,
                            style = MaterialTheme.typography.bodySmall,
                            modifier = Modifier.padding(12.dp),
                        )
                    }
                }
            }

            item {
                AscoTileCard(modifier = Modifier.fillMaxWidth()) {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(16.dp),
                        verticalArrangement = Arrangement.spacedBy(14.dp),
                    ) {
                        Text(
                            text = "Activity Details",
                            style = MaterialTheme.typography.titleMedium,
                            color = MaterialTheme.colorScheme.onSurface,
                        )

                        OutlinedTextField(
                            value = title,
                            onValueChange = {
                                title = it
                                validationError = null
                            },
                            label = { Text("Activity Title") },
                            placeholder = { Text("e.g., Media Literacy Workshop for NCR Faculty") },
                            singleLine = false,
                            maxLines = 2,
                            shape = RoundedCornerShape(12.dp),
                            modifier = Modifier
                                .fillMaxWidth()
                                .testTag("log_title_input"),
                        )

                        Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                            Text(
                                text = "Category",
                                style = MaterialTheme.typography.labelMedium,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                            FlowRow(
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                                verticalArrangement = Arrangement.spacedBy(6.dp),
                            ) {
                                ActivityCategory.entries.forEach { option ->
                                    FilterChip(
                                        selected = category == option,
                                        onClick = { category = option },
                                        label = {
                                            Text(
                                                text = option.shortLabel,
                                                style = MaterialTheme.typography.labelMedium,
                                            )
                                        },
                                        shape = RoundedCornerShape(999.dp),
                                    )
                                }
                            }
                        }

                        OutlinedTextField(
                            value = venue,
                            onValueChange = {
                                venue = it
                                validationError = null
                            },
                            label = { Text("Venue / Journal / Organization") },
                            placeholder = { Text("e.g., Journal of Media Ethics or ASCO Studio") },
                            singleLine = true,
                            shape = RoundedCornerShape(12.dp),
                            modifier = Modifier
                                .fillMaxWidth()
                                .testTag("log_venue_input"),
                        )

                        Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                            Text(
                                text = "Role Performed",
                                style = MaterialTheme.typography.labelMedium,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .horizontalScroll(rememberScrollState()),
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                            ) {
                                ROLE_PERFORMED_OPTIONS.forEach { role ->
                                    FilterChip(
                                        selected = rolePerformed == role,
                                        onClick = { rolePerformed = role },
                                        label = { Text(role, style = MaterialTheme.typography.labelMedium) },
                                        shape = RoundedCornerShape(999.dp),
                                    )
                                }
                            }
                        }

                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(10.dp),
                        ) {
                            OutlinedButton(
                                onClick = { showDatePicker = true },
                                shape = RoundedCornerShape(12.dp),
                                modifier = Modifier
                                    .weight(1f)
                                    .heightIn(min = 50.dp)
                                    .testTag("log_date_button"),
                            ) {
                                Icon(
                                    imageVector = Icons.Outlined.CalendarToday,
                                    contentDescription = null,
                                    modifier = Modifier.size(16.dp),
                                )
                                Spacer(modifier = Modifier.width(6.dp))
                                Text(activityDate, style = AscoMonoSmall, maxLines = 1)
                            }
                        }

                        Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                            Text(
                                text = "Academic Month",
                                style = MaterialTheme.typography.labelMedium,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .horizontalScroll(rememberScrollState()),
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                            ) {
                                SUBMISSION_MONTHS.forEach { month ->
                                    FilterChip(
                                        selected = academicMonth == month,
                                        onClick = { academicMonth = month },
                                        label = { Text(month.replace(" 2026", " '26")) },
                                        shape = RoundedCornerShape(999.dp),
                                    )
                                }
                            }
                        }

                        Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                            Text(
                                text = "Indexing / Recognition Level",
                                style = MaterialTheme.typography.labelMedium,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                            FlowRow(
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                                verticalArrangement = Arrangement.spacedBy(6.dp),
                            ) {
                                IndexingLevel.entries.forEach { level ->
                                    FilterChip(
                                        selected = indexingLevel == level.label,
                                        onClick = { indexingLevel = level.label },
                                        label = { Text(level.label) },
                                        shape = RoundedCornerShape(999.dp),
                                    )
                                }
                            }
                        }

                        OutlinedTextField(
                            value = description,
                            onValueChange = {
                                description = it
                                validationError = null
                            },
                            label = { Text("Summary & Academic Outcomes") },
                            placeholder = { Text("Briefly describe scope, participants, DOI/ISBN, or student outcomes...") },
                            minLines = 3,
                            maxLines = 6,
                            shape = RoundedCornerShape(12.dp),
                            modifier = Modifier
                                .fillMaxWidth()
                                .testTag("log_description_input"),
                        )
                    }
                }
            }

            // Evidence Photo Picker Card
            item {
                AscoTileCard(modifier = Modifier.fillMaxWidth()) {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(16.dp),
                        verticalArrangement = Arrangement.spacedBy(12.dp),
                    ) {
                        Text(
                            text = "Supporting Evidence",
                            style = MaterialTheme.typography.titleMedium,
                            color = MaterialTheme.colorScheme.onSurface,
                        )
                        Text(
                            text = "Attach a certificate, acceptance letter, or event photo using the system Photo Picker.",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )

                        if (!evidenceUri.isNullOrBlank()) {
                            Box(modifier = Modifier.fillMaxWidth()) {
                                AsyncImage(
                                    model = evidenceUri,
                                    contentDescription = stringResource(R.string.cd_evidence_preview),
                                    contentScale = ContentScale.Crop,
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .height(170.dp)
                                        .clip(RoundedCornerShape(12.dp)),
                                )
                                Surface(
                                    modifier = Modifier
                                        .align(Alignment.TopEnd)
                                        .padding(8.dp),
                                    color = MaterialTheme.colorScheme.surfaceContainerLowest.copy(alpha = 0.9f),
                                    shape = RoundedCornerShape(999.dp),
                                ) {
                                    IconButton(
                                        onClick = {
                                            evidenceUri = null
                                            evidenceLabel = null
                                        },
                                    ) {
                                        Icon(
                                            imageVector = Icons.Outlined.Close,
                                            contentDescription = "Remove evidence photo",
                                        )
                                    }
                                }
                            }
                        } else if (!evidenceLabel.isNullOrBlank()) {
                            Surface(
                                color = MaterialTheme.colorScheme.surfaceContainerLow,
                                shape = RoundedCornerShape(10.dp),
                                border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
                                modifier = Modifier.fillMaxWidth(),
                            ) {
                                Row(
                                    modifier = Modifier.padding(horizontal = 12.dp, vertical = 10.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                ) {
                                    Text(
                                        text = evidenceLabel!!,
                                        style = AscoMonoSmall,
                                        color = MaterialTheme.colorScheme.onSurface,
                                        modifier = Modifier.weight(1f),
                                    )
                                    IconButton(onClick = { evidenceLabel = null }) {
                                        Icon(Icons.Outlined.Close, contentDescription = "Remove attachment")
                                    }
                                }
                            }
                        }

                        OutlinedButton(
                            onClick = {
                                photoPickerLauncher.launch(
                                    PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly),
                                )
                            },
                            shape = RoundedCornerShape(12.dp),
                            modifier = Modifier
                                .fillMaxWidth()
                                .heightIn(min = 48.dp)
                                .testTag("attach_evidence_button"),
                        ) {
                            Icon(
                                imageVector = Icons.Outlined.AddPhotoAlternate,
                                contentDescription = null,
                                modifier = Modifier.size(18.dp),
                            )
                            Spacer(modifier = Modifier.width(8.dp))
                            Text(
                                text = if (evidenceUri != null) "Replace Evidence Photo"
                                else stringResource(R.string.action_attach_evidence),
                            )
                        }
                    }
                }
            }

            // Action Buttons
            item {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    OutlinedButton(
                        onClick = { validateAndSave(submit = false) },
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier
                            .weight(1f)
                            .heightIn(min = 50.dp)
                            .testTag("save_draft_button"),
                    ) {
                        Icon(Icons.Outlined.Save, contentDescription = null, modifier = Modifier.size(18.dp))
                        Spacer(modifier = Modifier.width(6.dp))
                        Text(stringResource(R.string.action_save_draft))
                    }
                    Button(
                        onClick = { validateAndSave(submit = true) },
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier
                            .weight(1.3f)
                            .heightIn(min = 50.dp)
                            .testTag("submit_review_button"),
                    ) {
                        Icon(Icons.Outlined.Send, contentDescription = null, modifier = Modifier.size(18.dp))
                        Spacer(modifier = Modifier.width(6.dp))
                        Text(stringResource(R.string.action_submit_review))
                    }
                }
            }
        }
    }

    if (showDatePicker) {
        val datePickerState = rememberDatePickerState()
        DatePickerDialog(
            onDismissRequest = { showDatePicker = false },
            confirmButton = {
                TextButton(
                    onClick = {
                        datePickerState.selectedDateMillis?.let { millis ->
                            activityDate = SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date(millis))
                        }
                        showDatePicker = false
                    },
                ) {
                    Text("Select")
                }
            },
            dismissButton = {
                TextButton(onClick = { showDatePicker = false }) {
                    Text("Cancel")
                }
            },
        ) {
            DatePicker(state = datePickerState)
        }
    }
}
