package com.example.data

import androidx.room.Dao
import androidx.room.Delete
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import androidx.room.Update
import kotlinx.coroutines.flow.Flow

@Dao
interface ActivityDao {

    @Query("SELECT * FROM activities ORDER BY updatedAtMillis DESC")
    fun observeAllActivities(): Flow<List<ActivityRecord>>

    @Query("SELECT * FROM activities WHERE facultyId = :facultyId ORDER BY updatedAtMillis DESC")
    fun observeActivitiesForFaculty(facultyId: String): Flow<List<ActivityRecord>>

    @Query("SELECT COUNT(*) FROM activities")
    suspend fun getCount(): Int

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insert(activity: ActivityRecord): Long

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertAll(activities: List<ActivityRecord>)

    @Update
    suspend fun update(activity: ActivityRecord)

    @Delete
    suspend fun delete(activity: ActivityRecord)

    @Query("DELETE FROM activities WHERE id = :id")
    suspend fun deleteById(id: Long)

    @Query("DELETE FROM activities")
    suspend fun clearAll()
}
