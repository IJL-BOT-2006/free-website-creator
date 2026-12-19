export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.17"
  }
  public: {
    Tables: {
      announcements: {
        Row: {
          archived: boolean
          audience: string
          content: string
          cover_url: string | null
          created_at: string
          created_by: string | null
          id: string
          pinned: boolean
          publish_date: string | null
          published: boolean
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          archived?: boolean
          audience?: string
          content: string
          cover_url?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          pinned?: boolean
          publish_date?: string | null
          published?: boolean
          title: string
          updated_at?: string
        }
        Update: {
          archived?: boolean
          audience?: string
          content?: string
          cover_url?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          pinned?: boolean
          publish_date?: string | null
          published?: boolean
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "announcements_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      circle_supervisors: {
        Row: {
          circle_id: string
          created_at: string
          id: string
          supervisor_id: string
        }
        ComputedFields: never
        Insert: {
          circle_id: string
          created_at?: string
          id?: string
          supervisor_id: string
        }
        Update: {
          circle_id?: string
          created_at?: string
          id?: string
          supervisor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "circle_supervisors_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: false
            referencedRelation: "circles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "circle_supervisors_supervisor_id_fkey"
            columns: ["supervisor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      circle_teachers: {
        Row: {
          circle_id: string
          created_at: string
          id: string
          teacher_id: string
        }
        ComputedFields: never
        Insert: {
          circle_id: string
          created_at?: string
          id?: string
          teacher_id: string
        }
        Update: {
          circle_id?: string
          created_at?: string
          id?: string
          teacher_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "circle_teachers_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: false
            referencedRelation: "circles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "circle_teachers_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      circles: {
        Row: {
          archived: boolean
          circle_type: string
          created_at: string
          days: string[]
          id: string
          level: string | null
          name: string
          notes: string | null
          status: Database["public"]["Enums"]["circle_status"]
          time_text: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          archived?: boolean
          circle_type?: string
          created_at?: string
          days?: string[]
          id?: string
          level?: string | null
          name: string
          notes?: string | null
          status?: Database["public"]["Enums"]["circle_status"]
          time_text?: string | null
          updated_at?: string
        }
        Update: {
          archived?: boolean
          circle_type?: string
          created_at?: string
          days?: string[]
          id?: string
          level?: string | null
          name?: string
          notes?: string | null
          status?: Database["public"]["Enums"]["circle_status"]
          time_text?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      exam_attempts: {
        Row: {
          grades: NonNullable<Json>
          id: string
          link_id: string
          pending: number
          reading_items: NonNullable<Json>
          responses: NonNullable<Json>
          score: number
          secret_hash: string
          snapshot: NonNullable<Json>
          started_at: string
          status: string
          student_name: string
          submitted_at: string | null
          total: number
        }
        ComputedFields: never
        Insert: {
          grades?: NonNullable<Json>
          id?: string
          link_id: string
          pending?: number
          reading_items?: NonNullable<Json>
          responses?: NonNullable<Json>
          score?: number
          secret_hash: string
          snapshot?: NonNullable<Json>
          started_at?: string
          status?: string
          student_name: string
          submitted_at?: string | null
          total?: number
        }
        Update: {
          grades?: NonNullable<Json>
          id?: string
          link_id?: string
          pending?: number
          reading_items?: NonNullable<Json>
          responses?: NonNullable<Json>
          score?: number
          secret_hash?: string
          snapshot?: NonNullable<Json>
          started_at?: string
          status?: string
          student_name?: string
          submitted_at?: string | null
          total?: number
        }
        Relationships: [
          {
            foreignKeyName: "exam_attempts_link_id_fkey"
            columns: ["link_id"]
            isOneToOne: false
            referencedRelation: "exam_links"
            referencedColumns: ["id"]
          },
        ]
      }
      exam_lessons: {
        Row: {
          active: boolean
          id: string
          level: number
          position: number
          reading_items: NonNullable<Json>
          source: string
          title: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          id: string
          level: number
          position?: number
          reading_items?: NonNullable<Json>
          source?: string
          title: string
        }
        Update: {
          active?: boolean
          id?: string
          level?: number
          position?: number
          reading_items?: NonNullable<Json>
          source?: string
          title?: string
        }
        Relationships: []
      }
      exam_links: {
        Row: {
          active: boolean
          created_at: string
          id: string
          lesson_ids: string[]
          level: number
          owner_id: string
          question_count: number
          recipient_name: string | null
          settings_key: string
          token: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          id?: string
          lesson_ids: string[]
          level: number
          owner_id: string
          question_count: number
          recipient_name?: string | null
          settings_key: string
          token?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          id?: string
          lesson_ids?: string[]
          level?: number
          owner_id?: string
          question_count?: number
          recipient_name?: string | null
          settings_key?: string
          token?: string
        }
        Relationships: []
      }
      exam_notifications: {
        Row: {
          attempt_id: string
          created_at: string
          id: string
          lesson_titles: string[]
          level: number
          seen: boolean
          student_name: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          attempt_id: string
          created_at?: string
          id?: string
          lesson_titles: string[]
          level: number
          seen?: boolean
          student_name: string
          user_id: string
        }
        Update: {
          attempt_id?: string
          created_at?: string
          id?: string
          lesson_titles?: string[]
          level?: number
          seen?: boolean
          student_name?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "exam_notifications_attempt_id_fkey"
            columns: ["attempt_id"]
            isOneToOne: false
            referencedRelation: "exam_attempts"
            referencedColumns: ["id"]
          },
        ]
      }
      exam_questions: {
        Row: {
          active: boolean
          content: NonNullable<Json>
          id: string
          lesson_id: string
          version: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          content: NonNullable<Json>
          id: string
          lesson_id: string
          version?: number
        }
        Update: {
          active?: boolean
          content?: NonNullable<Json>
          id?: string
          lesson_id?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "exam_questions_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "exam_lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      login_directory: {
        Row: {
          active: boolean
          full_name: string
          user_id: string
          username: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          full_name: string
          user_id: string
          username: string
        }
        Update: {
          active?: boolean
          full_name?: string
          user_id?: string
          username?: string
        }
        Relationships: []
      }
      memorization_reports: {
        Row: {
          amount: string | null
          approved: boolean
          approved_at: string | null
          approved_by: string | null
          circle_id: string
          created_at: string
          curriculum: string | null
          evaluation: string | null
          id: string
          notes: string | null
          report_date: string
          revision: string | null
          student_id: string
          teacher_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount?: string | null
          approved?: boolean
          approved_at?: string | null
          approved_by?: string | null
          circle_id: string
          created_at?: string
          curriculum?: string | null
          evaluation?: string | null
          id?: string
          notes?: string | null
          report_date?: string
          revision?: string | null
          student_id: string
          teacher_id?: string | null
          updated_at?: string
        }
        Update: {
          amount?: string | null
          approved?: boolean
          approved_at?: string | null
          approved_by?: string | null
          circle_id?: string
          created_at?: string
          curriculum?: string | null
          evaluation?: string | null
          id?: string
          notes?: string | null
          report_date?: string
          revision?: string | null
          student_id?: string
          teacher_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "memorization_reports_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "memorization_reports_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: false
            referencedRelation: "circles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "memorization_reports_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "memorization_reports_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          birth_date: string | null
          created_at: string
          education_level: string | null
          full_name: string
          id: string
          notes: string | null
          notify_announcements: boolean
          notify_requests: boolean
          notify_tasks: boolean
          occupation: string | null
          origin_country: string | null
          phone: string | null
          phone_code: string | null
          residence_country: string | null
          status: Database["public"]["Enums"]["account_status"]
          updated_at: string
          username: string
          username_display: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          birth_date?: string | null
          created_at?: string
          education_level?: string | null
          full_name: string
          id: string
          notes?: string | null
          notify_announcements?: boolean
          notify_requests?: boolean
          notify_tasks?: boolean
          occupation?: string | null
          origin_country?: string | null
          phone?: string | null
          phone_code?: string | null
          residence_country?: string | null
          status?: Database["public"]["Enums"]["account_status"]
          updated_at?: string
          username: string
          username_display?: string | null
        }
        Update: {
          avatar_url?: string | null
          birth_date?: string | null
          created_at?: string
          education_level?: string | null
          full_name?: string
          id?: string
          notes?: string | null
          notify_announcements?: boolean
          notify_requests?: boolean
          notify_tasks?: boolean
          occupation?: string | null
          origin_country?: string | null
          phone?: string | null
          phone_code?: string | null
          residence_country?: string | null
          status?: Database["public"]["Enums"]["account_status"]
          updated_at?: string
          username?: string
          username_display?: string | null
        }
        Relationships: []
      }
      requests: {
        Row: {
          assignee_id: string | null
          attachment_url: string | null
          circle_id: string | null
          created_at: string
          created_by: string
          decided_at: string | null
          decided_by: string | null
          decision_notes: string | null
          follow_up_date: string | null
          id: string
          notes: string | null
          priority: string
          reason: string
          request_no: number
          request_type: string
          status: Database["public"]["Enums"]["request_status"]
          student_id: string | null
          target_circle_id: string | null
          teacher_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assignee_id?: string | null
          attachment_url?: string | null
          circle_id?: string | null
          created_at?: string
          created_by: string
          decided_at?: string | null
          decided_by?: string | null
          decision_notes?: string | null
          follow_up_date?: string | null
          id?: string
          notes?: string | null
          priority?: string
          reason: string
          request_no?: never
          request_type: string
          status?: Database["public"]["Enums"]["request_status"]
          student_id?: string | null
          target_circle_id?: string | null
          teacher_id?: string | null
          updated_at?: string
        }
        Update: {
          assignee_id?: string | null
          attachment_url?: string | null
          circle_id?: string | null
          created_at?: string
          created_by?: string
          decided_at?: string | null
          decided_by?: string | null
          decision_notes?: string | null
          follow_up_date?: string | null
          id?: string
          notes?: string | null
          priority?: string
          reason?: string
          request_no?: never
          request_type?: string
          status?: Database["public"]["Enums"]["request_status"]
          student_id?: string | null
          target_circle_id?: string | null
          teacher_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "requests_assignee_id_fkey"
            columns: ["assignee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "requests_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: false
            referencedRelation: "circles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "requests_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "requests_decided_by_fkey"
            columns: ["decided_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "requests_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "requests_target_circle_id_fkey"
            columns: ["target_circle_id"]
            isOneToOne: false
            referencedRelation: "circles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "requests_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      resources: {
        Row: {
          archived: boolean
          audience: string
          category: string
          created_at: string
          created_by: string | null
          file_url: string | null
          folder: string | null
          id: string
          name: string
          notes: string | null
          url: string | null
        }
        ComputedFields: never
        Insert: {
          archived?: boolean
          audience?: string
          category?: string
          created_at?: string
          created_by?: string | null
          file_url?: string | null
          folder?: string | null
          id?: string
          name: string
          notes?: string | null
          url?: string | null
        }
        Update: {
          archived?: boolean
          audience?: string
          category?: string
          created_at?: string
          created_by?: string | null
          file_url?: string | null
          folder?: string | null
          id?: string
          name?: string
          notes?: string | null
          url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "resources_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      student_archives: {
        Row: {
          file_path: string
          file_size: number
          generated_at: string
          id: string
          lesson_count: number
          source_hash: string
          student_id: string
          student_name: string
          year: number
        }
        ComputedFields: never
        Insert: {
          file_path: string
          file_size: number
          generated_at?: string
          id?: string
          lesson_count: number
          source_hash: string
          student_id: string
          student_name: string
          year: number
        }
        Update: {
          file_path?: string
          file_size?: number
          generated_at?: string
          id?: string
          lesson_count?: number
          source_hash?: string
          student_id?: string
          student_name?: string
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "student_archives_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      student_attendance: {
        Row: {
          circle_id: string
          created_at: string
          id: string
          notes: string | null
          recorded_by: string | null
          session_date: string
          status: Database["public"]["Enums"]["attendance_status"]
          student_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          circle_id: string
          created_at?: string
          id?: string
          notes?: string | null
          recorded_by?: string | null
          session_date?: string
          status: Database["public"]["Enums"]["attendance_status"]
          student_id: string
          updated_at?: string
        }
        Update: {
          circle_id?: string
          created_at?: string
          id?: string
          notes?: string | null
          recorded_by?: string | null
          session_date?: string
          status?: Database["public"]["Enums"]["attendance_status"]
          student_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_attendance_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: false
            referencedRelation: "circles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_attendance_recorded_by_fkey"
            columns: ["recorded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_attendance_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      student_events: {
        Row: {
          actor_id: string | null
          created_at: string
          event_type: string
          from_value: string | null
          id: string
          notes: string | null
          reason: string | null
          student_id: string
          to_value: string | null
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          created_at?: string
          event_type: string
          from_value?: string | null
          id?: string
          notes?: string | null
          reason?: string | null
          student_id: string
          to_value?: string | null
        }
        Update: {
          actor_id?: string | null
          created_at?: string
          event_type?: string
          from_value?: string | null
          id?: string
          notes?: string | null
          reason?: string | null
          student_id?: string
          to_value?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "student_events_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_events_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      student_lessons: {
        Row: {
          created_at: string
          created_by: string | null
          homework: string | null
          homework_score: number | null
          id: string
          lesson_date: string
          note: string | null
          recitation: string | null
          recitation_score: number | null
          revision: string | null
          revision_score: number | null
          score: number | null
          student_id: string
          tajweed: string | null
          tajweed_score: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          homework?: string | null
          homework_score?: number | null
          id?: string
          lesson_date?: string
          note?: string | null
          recitation?: string | null
          recitation_score?: number | null
          revision?: string | null
          revision_score?: number | null
          score?: number | null
          student_id: string
          tajweed?: string | null
          tajweed_score?: number | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          homework?: string | null
          homework_score?: number | null
          id?: string
          lesson_date?: string
          note?: string | null
          recitation?: string | null
          recitation_score?: number | null
          revision?: string | null
          revision_score?: number | null
          score?: number | null
          student_id?: string
          tajweed?: string | null
          tajweed_score?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_lessons_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      student_level_completions: {
        Row: { id: string; student_id: string; level_index: number; completed_level: string; next_level: string; score: number | null; completed_at: string; approved_by: string }
        ComputedFields: never
        Insert: { id?: string; student_id: string; level_index: number; completed_level: string; next_level: string; score?: number | null; completed_at?: string; approved_by: string }
        Update: { id?: string; student_id?: string; level_index?: number; completed_level?: string; next_level?: string; score?: number | null; completed_at?: string; approved_by?: string }
        Relationships: [{ foreignKeyName: "student_level_completions_student_id_fkey"; columns: ["student_id"]; isOneToOne: false; referencedRelation: "students"; referencedColumns: ["id"] }]
      }
      students: {
        Row: {
          birth_date: string | null
          circle_id: string | null
          country: string | null
          created_at: string
          education_level: string | null
          enrolled_at: string
          full_name: string
          id: string
          level: string | null
          notes: string | null
          occupation: string | null
          origin_country: string | null
          phone: string | null
          phone_code: string | null
          pledges_count: number
          status: Database["public"]["Enums"]["student_status"]
          updated_at: string
          warnings_count: number
        }
        ComputedFields: never
        Insert: {
          birth_date?: string | null
          circle_id?: string | null
          country?: string | null
          created_at?: string
          education_level?: string | null
          enrolled_at?: string
          full_name: string
          id?: string
          level?: string | null
          notes?: string | null
          occupation?: string | null
          origin_country?: string | null
          phone?: string | null
          phone_code?: string | null
          pledges_count?: number
          status?: Database["public"]["Enums"]["student_status"]
          updated_at?: string
          warnings_count?: number
        }
        Update: {
          birth_date?: string | null
          circle_id?: string | null
          country?: string | null
          created_at?: string
          education_level?: string | null
          enrolled_at?: string
          full_name?: string
          id?: string
          level?: string | null
          notes?: string | null
          occupation?: string | null
          origin_country?: string | null
          phone?: string | null
          phone_code?: string | null
          pledges_count?: number
          status?: Database["public"]["Enums"]["student_status"]
          updated_at?: string
          warnings_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "students_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: false
            referencedRelation: "circles"
            referencedColumns: ["id"]
          },
        ]
      }
      system_logs: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          details: Json | null
          id: string
          module: string
          result: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          details?: Json | null
          id?: string
          module: string
          result?: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          details?: Json | null
          id?: string
          module?: string
          result?: string
        }
        Relationships: [
          {
            foreignKeyName: "system_logs_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      tasks: {
        Row: {
          assignee_id: string
          attachment_url: string | null
          coordinator_id: string | null
          created_at: string
          created_by: string
          description: string | null
          due_date: string | null
          id: string
          notes: string | null
          priority: string
          status: Database["public"]["Enums"]["task_status"]
          subtasks: NonNullable<Json>
          task_no: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assignee_id: string
          attachment_url?: string | null
          coordinator_id?: string | null
          created_at?: string
          created_by: string
          description?: string | null
          due_date?: string | null
          id?: string
          notes?: string | null
          priority?: string
          status?: Database["public"]["Enums"]["task_status"]
          subtasks?: NonNullable<Json>
          task_no?: never
          title: string
          updated_at?: string
        }
        Update: {
          assignee_id?: string
          attachment_url?: string | null
          coordinator_id?: string | null
          created_at?: string
          created_by?: string
          description?: string | null
          due_date?: string | null
          id?: string
          notes?: string | null
          priority?: string
          status?: Database["public"]["Enums"]["task_status"]
          subtasks?: NonNullable<Json>
          task_no?: never
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tasks_assignee_id_fkey"
            columns: ["assignee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_coordinator_id_fkey"
            columns: ["coordinator_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      teacher_attendance: {
        Row: {
          circle_id: string
          created_at: string
          id: string
          makeup_date: string | null
          makeup_done: boolean
          reason: string | null
          recorded_by: string | null
          session_date: string
          status: Database["public"]["Enums"]["attendance_status"]
          teacher_id: string
        }
        ComputedFields: never
        Insert: {
          circle_id: string
          created_at?: string
          id?: string
          makeup_date?: string | null
          makeup_done?: boolean
          reason?: string | null
          recorded_by?: string | null
          session_date?: string
          status: Database["public"]["Enums"]["attendance_status"]
          teacher_id: string
        }
        Update: {
          circle_id?: string
          created_at?: string
          id?: string
          makeup_date?: string | null
          makeup_done?: boolean
          reason?: string | null
          recorded_by?: string | null
          session_date?: string
          status?: Database["public"]["Enums"]["attendance_status"]
          teacher_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "teacher_attendance_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: false
            referencedRelation: "circles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "teacher_attendance_recorded_by_fkey"
            columns: ["recorded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "teacher_attendance_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      can_view_circle: {
        Args: { _circle_id: string; _user_id: string }
        Returns: boolean
      }
      can_view_student: {
        Args: { _student_id: string; _user_id: string }
        Returns: boolean
      }
      decide_admin_request: {
        Args: { _approve: boolean; _id: string; _notes: string }
        Returns: undefined
      }
      exam_can_view: { Args: { _owner: string }; Returns: boolean }
      exam_catalog: { Args: Record<PropertyKey, never>; Returns: Json }
      exam_copy_link: {
        Args: { _count: number; _lessons: string[]; _level: number }
        Returns: Json
      }
      exam_copy_named_link: {
        Args: {
          _count: number
          _lessons: string[]
          _level: number
          _recipient: string
        }
        Returns: Json
      }
      exam_grade: {
        Args: { _id: string; _qid: string; _score: number }
        Returns: undefined
      }
      exam_public_attempt: {
        Args: { _id: string; _secret: string }
        Returns: Json
      }
      exam_public_link: { Args: { _token: string }; Returns: Json }
      exam_save: {
        Args: {
          _id: string
          _responses: Json
          _secret: string
          _submit?: boolean
        }
        Returns: Json
      }
      exam_start: {
        Args: { _name: string; _secret: string; _token: string }
        Returns: Json
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_admin: { Args: { _user_id: string }; Returns: boolean }
      is_staff: { Args: { _user_id: string }; Returns: boolean }
      promote_student_level: {
        Args: { _student_id: string; _expected_level: string; _next_index: number; _circle_id?: string | null; _score?: number | null }
        Returns: undefined
      }
      record_student_event: {
        Args: { _event: string; _reason: string; _student_id: string }
        Returns: undefined
      }
      student_archive_pending: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      supervises_circle: {
        Args: { _circle_id: string; _user_id: string }
        Returns: boolean
      }
      teaches_circle: {
        Args: { _circle_id: string; _user_id: string }
        Returns: boolean
      }
    }
    Enums: {
      account_status: "active" | "suspended" | "archived"
      app_role: "manager" | "deputy" | "supervisor" | "teacher"
      attendance_status: "present" | "excused" | "unexcused"
      circle_status: "active" | "paused" | "closed"
      request_status: "pending" | "approved" | "rejected" | "archived"
      student_status: "active" | "paused" | "warned" | "expelled"
      task_status: "in_progress" | "done" | "not_done"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      account_status: ["active", "suspended", "archived"],
      app_role: ["manager", "deputy", "supervisor", "teacher"],
      attendance_status: ["present", "excused", "unexcused"],
      circle_status: ["active", "paused", "closed"],
      request_status: ["pending", "approved", "rejected", "archived"],
      student_status: ["active", "paused", "warned", "expelled"],
      task_status: ["in_progress", "done", "not_done"],
    },
  },
} as const
