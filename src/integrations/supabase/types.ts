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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      events: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          service_date: string
          service_model_id: string
          service_time: string
          title: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          service_date: string
          service_model_id: string
          service_time?: string
          title?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          service_date?: string
          service_model_id?: string
          service_time?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "events_service_model_id_fkey"
            columns: ["service_model_id"]
            isOneToOne: false
            referencedRelation: "service_models"
            referencedColumns: ["id"]
          },
        ]
      }
      external_calendars: {
        Row: {
          created_at: string
          ics_url: string
          id: string
          is_active: boolean
          name: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          ics_url: string
          id?: string
          is_active?: boolean
          name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          ics_url?: string
          id?: string
          is_active?: boolean
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      liturgy_items: {
        Row: {
          content: string
          created_at: string
          created_by: string | null
          event_id: string | null
          font_size: number
          font_style: string
          id: string
          is_wl_note: boolean
          kind: string
          label: string
          position: number
          service_schedule_id: string | null
          song_id: string | null
          song_languages: string[] | null
          text_align: string
          updated_at: string
        }
        Insert: {
          content?: string
          created_at?: string
          created_by?: string | null
          event_id?: string | null
          font_size?: number
          font_style?: string
          id?: string
          is_wl_note?: boolean
          kind?: string
          label?: string
          position?: number
          service_schedule_id?: string | null
          song_id?: string | null
          song_languages?: string[] | null
          text_align?: string
          updated_at?: string
        }
        Update: {
          content?: string
          created_at?: string
          created_by?: string | null
          event_id?: string | null
          font_size?: number
          font_style?: string
          id?: string
          is_wl_note?: boolean
          kind?: string
          label?: string
          position?: number
          service_schedule_id?: string | null
          song_id?: string | null
          song_languages?: string[] | null
          text_align?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "liturgy_items_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "liturgy_items_service_schedule_id_fkey"
            columns: ["service_schedule_id"]
            isOneToOne: false
            referencedRelation: "service_schedules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "liturgy_items_song_id_fkey"
            columns: ["song_id"]
            isOneToOne: false
            referencedRelation: "songs"
            referencedColumns: ["id"]
          },
        ]
      }
      member_service_models: {
        Row: {
          created_at: string
          id: string
          service_model_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          service_model_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          service_model_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "member_service_models_service_model_id_fkey"
            columns: ["service_model_id"]
            isOneToOne: false
            referencedRelation: "service_models"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "member_service_models_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      member_service_roles: {
        Row: {
          created_at: string
          id: string
          service_role_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          service_role_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          service_role_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "member_service_roles_service_role_id_fkey"
            columns: ["service_role_id"]
            isOneToOne: false
            referencedRelation: "service_roles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "member_service_roles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      musician_notes: {
        Row: {
          created_at: string
          event_id: string | null
          id: string
          notes: string
          song_id: string
          song_key: string
          style: string
          tempo: string
          tone: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          event_id?: string | null
          id?: string
          notes?: string
          song_id: string
          song_key?: string
          style?: string
          tempo?: string
          tone?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          event_id?: string | null
          id?: string
          notes?: string
          song_id?: string
          song_key?: string
          style?: string
          tempo?: string
          tone?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "musician_notes_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "musician_notes_song_id_fkey"
            columns: ["song_id"]
            isOneToOne: false
            referencedRelation: "songs"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string
          id: string
          is_active: boolean
          login_name: string | null
          must_set_password: boolean
          password_reset_pending: boolean
        }
        Insert: {
          created_at?: string
          display_name?: string
          id: string
          is_active?: boolean
          login_name?: string | null
          must_set_password?: boolean
          password_reset_pending?: boolean
        }
        Update: {
          created_at?: string
          display_name?: string
          id?: string
          is_active?: boolean
          login_name?: string | null
          must_set_password?: boolean
          password_reset_pending?: boolean
        }
        Relationships: []
      }
      schedule_assignments: {
        Row: {
          created_at: string
          id: string
          notes: string
          schedule_id: string
          service_role_id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          notes?: string
          schedule_id: string
          service_role_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          notes?: string
          schedule_id?: string
          service_role_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "schedule_assignments_schedule_id_fkey"
            columns: ["schedule_id"]
            isOneToOne: false
            referencedRelation: "service_schedules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "schedule_assignments_service_role_id_fkey"
            columns: ["service_role_id"]
            isOneToOne: false
            referencedRelation: "service_roles"
            referencedColumns: ["id"]
          },
        ]
      }
      service_model_components: {
        Row: {
          created_at: string
          id: string
          kind: string
          label: string
          position: number
          service_model_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          kind?: string
          label: string
          position?: number
          service_model_id: string
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          label?: string
          position?: number
          service_model_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "service_model_components_service_model_id_fkey"
            columns: ["service_model_id"]
            isOneToOne: false
            referencedRelation: "service_models"
            referencedColumns: ["id"]
          },
        ]
      }
      service_models: {
        Row: {
          created_at: string
          description: string
          id: string
          is_active: boolean
          name: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string
          id?: string
          is_active?: boolean
          name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string
          id?: string
          is_active?: boolean
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      service_roles: {
        Row: {
          created_at: string
          id: string
          name: string
          position: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          position?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          position?: number
          updated_at?: string
        }
        Relationships: []
      }
      service_schedules: {
        Row: {
          archived_at: string | null
          bible_verses: string
          created_at: string
          id: string
          sermon_topic: string
          service_date: string
          service_model_id: string | null
          service_time: string
          updated_at: string
        }
        Insert: {
          archived_at?: string | null
          bible_verses?: string
          created_at?: string
          id?: string
          sermon_topic?: string
          service_date: string
          service_model_id?: string | null
          service_time: string
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          bible_verses?: string
          created_at?: string
          id?: string
          sermon_topic?: string
          service_date?: string
          service_model_id?: string | null
          service_time?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "service_schedules_service_model_id_fkey"
            columns: ["service_model_id"]
            isOneToOne: false
            referencedRelation: "service_models"
            referencedColumns: ["id"]
          },
        ]
      }
      song_lyrics: {
        Row: {
          created_at: string
          id: string
          language: string
          lyrics: string
          song_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          language: string
          lyrics?: string
          song_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          language?: string
          lyrics?: string
          song_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "song_lyrics_song_id_fkey"
            columns: ["song_id"]
            isOneToOne: false
            referencedRelation: "songs"
            referencedColumns: ["id"]
          },
        ]
      }
      song_source_config: {
        Row: {
          col_author: string
          col_key: string
          col_lyrics: string
          col_title: string
          created_at: string
          id: string
          last_import_at: string | null
          sheet_range: string
          spreadsheet_id: string
          updated_at: string
        }
        Insert: {
          col_author?: string
          col_key?: string
          col_lyrics?: string
          col_title?: string
          created_at?: string
          id?: string
          last_import_at?: string | null
          sheet_range?: string
          spreadsheet_id?: string
          updated_at?: string
        }
        Update: {
          col_author?: string
          col_key?: string
          col_lyrics?: string
          col_title?: string
          created_at?: string
          id?: string
          last_import_at?: string | null
          sheet_range?: string
          spreadsheet_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      songs: {
        Row: {
          author: string
          created_at: string
          created_by: string | null
          default_key: string
          id: string
          title: string
          updated_at: string
        }
        Insert: {
          author?: string
          created_at?: string
          created_by?: string | null
          default_key?: string
          id?: string
          title: string
          updated_at?: string
        }
        Update: {
          author?: string
          created_at?: string
          created_by?: string | null
          default_key?: string
          id?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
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
      [_ in never]: never
    }
    Enums: {
      app_role: "admin" | "committee" | "worship_leader" | "singer" | "musician"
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
      app_role: ["admin", "committee", "worship_leader", "singer", "musician"],
    },
  },
} as const
