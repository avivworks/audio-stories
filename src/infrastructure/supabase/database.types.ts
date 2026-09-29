export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never;
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      graphql: {
        Args: {
          extensions?: Json;
          operationName?: string;
          query?: string;
          variables?: Json;
        };
        Returns: Json;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  public: {
    Tables: {
      benchmark_clips: {
        Row: {
          created_at: string;
          duration_ms: number;
          id: string;
          language: string;
          model: string | null;
          passage_id: string;
          provider: string;
          storage_path: string;
          voice: string;
        };
        Insert: {
          created_at?: string;
          duration_ms: number;
          id?: string;
          language: string;
          model?: string | null;
          passage_id: string;
          provider: string;
          storage_path: string;
          voice: string;
        };
        Update: {
          created_at?: string;
          duration_ms?: number;
          id?: string;
          language?: string;
          model?: string | null;
          passage_id?: string;
          provider?: string;
          storage_path?: string;
          voice?: string;
        };
        Relationships: [];
      };
      benchmark_ratings: {
        Row: {
          clip_id: string;
          created_at: string;
          followed: string;
          names_and_dialogue: number;
          naturalness: number;
          notes: string;
          pleasant: number;
          pronunciation: number;
          session_id: string;
        };
        Insert: {
          clip_id: string;
          created_at?: string;
          followed: string;
          names_and_dialogue: number;
          naturalness: number;
          notes?: string;
          pleasant: number;
          pronunciation: number;
          session_id: string;
        };
        Update: {
          clip_id?: string;
          created_at?: string;
          followed?: string;
          names_and_dialogue?: number;
          naturalness?: number;
          notes?: string;
          pleasant?: number;
          pronunciation?: number;
          session_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "benchmark_ratings_clip_id_fkey";
            columns: ["clip_id"];
            isOneToOne: false;
            referencedRelation: "benchmark_clips";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "benchmark_ratings_session_id_fkey";
            columns: ["session_id"];
            isOneToOne: false;
            referencedRelation: "benchmark_sessions";
            referencedColumns: ["id"];
          },
        ];
      };
      benchmark_sessions: {
        Row: {
          child_age: number | null;
          created_at: string;
          id: string;
          language: string;
          operator_id: string;
        };
        Insert: {
          child_age?: number | null;
          created_at?: string;
          id?: string;
          language: string;
          operator_id?: string;
        };
        Update: {
          child_age?: number | null;
          created_at?: string;
          id?: string;
          language?: string;
          operator_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "benchmark_sessions_operator_id_fkey";
            columns: ["operator_id"];
            isOneToOne: false;
            referencedRelation: "parents";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "benchmark_sessions_operator_id_fkey";
            columns: ["operator_id"];
            isOneToOne: false;
            referencedRelation: "pilot_family_cohorts";
            referencedColumns: ["parent_id"];
          },
        ];
      };
      child_profiles: {
        Row: {
          age_years: number;
          created_at: string;
          id: string;
          nickname: string;
          parent_id: string;
          preferences: string;
        };
        Insert: {
          age_years: number;
          created_at?: string;
          id?: string;
          nickname: string;
          parent_id: string;
          preferences?: string;
        };
        Update: {
          age_years?: number;
          created_at?: string;
          id?: string;
          nickname?: string;
          parent_id?: string;
          preferences?: string;
        };
        Relationships: [
          {
            foreignKeyName: "child_profiles_parent_id_fkey";
            columns: ["parent_id"];
            isOneToOne: false;
            referencedRelation: "parents";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "child_profiles_parent_id_fkey";
            columns: ["parent_id"];
            isOneToOne: false;
            referencedRelation: "pilot_family_cohorts";
            referencedColumns: ["parent_id"];
          },
        ];
      };
      consents: {
        Row: {
          accepted_at: string;
          id: number;
          parent_id: string;
          providers: string[];
        };
        Insert: {
          accepted_at?: string;
          id?: never;
          parent_id: string;
          providers: string[];
        };
        Update: {
          accepted_at?: string;
          id?: never;
          parent_id?: string;
          providers?: string[];
        };
        Relationships: [
          {
            foreignKeyName: "consents_parent_id_fkey";
            columns: ["parent_id"];
            isOneToOne: false;
            referencedRelation: "parents";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "consents_parent_id_fkey";
            columns: ["parent_id"];
            isOneToOne: false;
            referencedRelation: "pilot_family_cohorts";
            referencedColumns: ["parent_id"];
          },
        ];
      };
      family_tags: {
        Row: {
          created_at: string;
          parent_id: string;
          tag: string;
        };
        Insert: {
          created_at?: string;
          parent_id: string;
          tag: string;
        };
        Update: {
          created_at?: string;
          parent_id?: string;
          tag?: string;
        };
        Relationships: [
          {
            foreignKeyName: "family_tags_parent_id_fkey";
            columns: ["parent_id"];
            isOneToOne: false;
            referencedRelation: "parents";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "family_tags_parent_id_fkey";
            columns: ["parent_id"];
            isOneToOne: false;
            referencedRelation: "pilot_family_cohorts";
            referencedColumns: ["parent_id"];
          },
        ];
      };
      jobs: {
        Row: {
          attempts: number;
          created_at: string;
          id: number;
          kind: string;
          last_error: string | null;
          locked_until: string | null;
          max_attempts: number;
          run_after: string;
          slot_key: string | null;
          state: string;
          version_id: string;
        };
        Insert: {
          attempts?: number;
          created_at?: string;
          id?: never;
          kind: string;
          last_error?: string | null;
          locked_until?: string | null;
          max_attempts?: number;
          run_after?: string;
          slot_key?: string | null;
          state?: string;
          version_id: string;
        };
        Update: {
          attempts?: number;
          created_at?: string;
          id?: never;
          kind?: string;
          last_error?: string | null;
          locked_until?: string | null;
          max_attempts?: number;
          run_after?: string;
          slot_key?: string | null;
          state?: string;
          version_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "jobs_version_id_fkey";
            columns: ["version_id"];
            isOneToOne: false;
            referencedRelation: "story_versions";
            referencedColumns: ["id"];
          },
        ];
      };
      library_entries: {
        Row: {
          added_at: string;
          child_profile_id: string;
          story_id: string;
        };
        Insert: {
          added_at?: string;
          child_profile_id: string;
          story_id: string;
        };
        Update: {
          added_at?: string;
          child_profile_id?: string;
          story_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "library_entries_child_profile_id_fkey";
            columns: ["child_profile_id"];
            isOneToOne: false;
            referencedRelation: "child_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "library_entries_story_id_fkey";
            columns: ["story_id"];
            isOneToOne: false;
            referencedRelation: "stories";
            referencedColumns: ["id"];
          },
        ];
      };
      narration_assets: {
        Row: {
          duration_ms: number | null;
          error: string | null;
          slot_key: string;
          source: string;
          status: string;
          storage_path: string | null;
          updated_at: string;
          version_id: string;
        };
        Insert: {
          duration_ms?: number | null;
          error?: string | null;
          slot_key: string;
          source: string;
          status?: string;
          storage_path?: string | null;
          updated_at?: string;
          version_id: string;
        };
        Update: {
          duration_ms?: number | null;
          error?: string | null;
          slot_key?: string;
          source?: string;
          status?: string;
          storage_path?: string | null;
          updated_at?: string;
          version_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "narration_assets_version_id_fkey";
            columns: ["version_id"];
            isOneToOne: false;
            referencedRelation: "story_versions";
            referencedColumns: ["id"];
          },
        ];
      };
      parents: {
        Row: {
          created_at: string;
          id: string;
          is_operator: boolean;
        };
        Insert: {
          created_at?: string;
          id: string;
          is_operator?: boolean;
        };
        Update: {
          created_at?: string;
          id?: string;
          is_operator?: boolean;
        };
        Relationships: [];
      };
      pilot_events: {
        Row: {
          child_profile_id: string | null;
          event_type: string;
          id: number;
          occurred_at: string;
          parent_id: string;
          properties: Json;
          story_id: string | null;
          version_id: string | null;
        };
        Insert: {
          child_profile_id?: string | null;
          event_type: string;
          id?: never;
          occurred_at?: string;
          parent_id?: string;
          properties?: Json;
          story_id?: string | null;
          version_id?: string | null;
        };
        Update: {
          child_profile_id?: string | null;
          event_type?: string;
          id?: never;
          occurred_at?: string;
          parent_id?: string;
          properties?: Json;
          story_id?: string | null;
          version_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "pilot_events_child_profile_id_fkey";
            columns: ["child_profile_id"];
            isOneToOne: false;
            referencedRelation: "child_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "pilot_events_parent_id_fkey";
            columns: ["parent_id"];
            isOneToOne: false;
            referencedRelation: "parents";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "pilot_events_parent_id_fkey";
            columns: ["parent_id"];
            isOneToOne: false;
            referencedRelation: "pilot_family_cohorts";
            referencedColumns: ["parent_id"];
          },
          {
            foreignKeyName: "pilot_events_story_id_fkey";
            columns: ["story_id"];
            isOneToOne: false;
            referencedRelation: "stories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "pilot_events_version_id_fkey";
            columns: ["version_id"];
            isOneToOne: false;
            referencedRelation: "story_versions";
            referencedColumns: ["id"];
          },
        ];
      };
      stories: {
        Row: {
          child_profile_id: string | null;
          created_at: string;
          id: string;
          is_baseline: boolean;
          parent_id: string;
          published_version_id: string | null;
          removed_at: string | null;
        };
        Insert: {
          child_profile_id?: string | null;
          created_at?: string;
          id?: string;
          is_baseline?: boolean;
          parent_id: string;
          published_version_id?: string | null;
          removed_at?: string | null;
        };
        Update: {
          child_profile_id?: string | null;
          created_at?: string;
          id?: string;
          is_baseline?: boolean;
          parent_id?: string;
          published_version_id?: string | null;
          removed_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "stories_child_profile_id_fkey";
            columns: ["child_profile_id"];
            isOneToOne: false;
            referencedRelation: "child_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "stories_parent_id_fkey";
            columns: ["parent_id"];
            isOneToOne: false;
            referencedRelation: "parents";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "stories_parent_id_fkey";
            columns: ["parent_id"];
            isOneToOne: false;
            referencedRelation: "pilot_family_cohorts";
            referencedColumns: ["parent_id"];
          },
          {
            foreignKeyName: "stories_published_version_fk";
            columns: ["published_version_id"];
            isOneToOne: false;
            referencedRelation: "story_versions";
            referencedColumns: ["id"];
          },
        ];
      };
      story_versions: {
        Row: {
          created_at: string;
          document: Json | null;
          failure: Json | null;
          id: string;
          inputs: Json;
          language: string;
          manifest: Json | null;
          shape: string;
          state: string;
          story_id: string;
          updated_at: string;
          version_number: number;
        };
        Insert: {
          created_at?: string;
          document?: Json | null;
          failure?: Json | null;
          id?: string;
          inputs?: Json;
          language: string;
          manifest?: Json | null;
          shape: string;
          state?: string;
          story_id: string;
          updated_at?: string;
          version_number: number;
        };
        Update: {
          created_at?: string;
          document?: Json | null;
          failure?: Json | null;
          id?: string;
          inputs?: Json;
          language?: string;
          manifest?: Json | null;
          shape?: string;
          state?: string;
          story_id?: string;
          updated_at?: string;
          version_number?: number;
        };
        Relationships: [
          {
            foreignKeyName: "story_versions_story_id_fkey";
            columns: ["story_id"];
            isOneToOne: false;
            referencedRelation: "stories";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      benchmark_results: {
        Row: {
          followed_share: number | null;
          language: string | null;
          model: string | null;
          names_and_dialogue: number | null;
          naturalness: number | null;
          pleasant: number | null;
          pronunciation: number | null;
          provider: string | null;
          ratings: number | null;
          voice: string | null;
        };
        Relationships: [];
      };
      pilot_family_cohorts: {
        Row: {
          cohort: string | null;
          existing_device_user: boolean | null;
          parent_id: string | null;
        };
        Insert: {
          cohort?: never;
          existing_device_user?: never;
          parent_id?: string | null;
        };
        Update: {
          cohort?: never;
          existing_device_user?: never;
          parent_id?: string | null;
        };
        Relationships: [];
      };
      pilot_metrics: {
        Row: {
          cohort: string | null;
          existing_device_user: boolean | null;
          metric: string | null;
          question: string | null;
          value: number | null;
        };
        Relationships: [];
      };
    };
    Functions: {
      can_read_version: { Args: { target: string }; Returns: boolean };
      claim_job: {
        Args: { lease_seconds?: number };
        Returns: {
          attempts: number;
          created_at: string;
          id: number;
          kind: string;
          last_error: string | null;
          locked_until: string | null;
          max_attempts: number;
          run_after: string;
          slot_key: string | null;
          state: string;
          version_id: string;
        }[];
        SetofOptions: {
          from: "*";
          to: "jobs";
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
      is_operator: { Args: never; Returns: boolean };
      owns_story: { Args: { target: string }; Returns: boolean };
      publish_version: {
        Args: { new_manifest: Json; target: string };
        Returns: boolean;
      };
      trigger_job_sweep: { Args: never; Returns: undefined };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    keyof (DefaultSchema["Tables"] & DefaultSchema["Views"]) | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const;
