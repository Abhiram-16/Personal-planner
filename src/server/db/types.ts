export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1";
  };
  public: {
    Tables: {
      api_keys: {
        Row: {
          created_at: string;
          id: string;
          key_hash: string;
          last_used_at: string | null;
          name: string;
          prefix: string;
          revoked_at: string | null;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          key_hash: string;
          last_used_at?: string | null;
          name: string;
          prefix: string;
          revoked_at?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          key_hash?: string;
          last_used_at?: string | null;
          name?: string;
          prefix?: string;
          revoked_at?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      areas: {
        Row: {
          archived_at: string | null;
          color: string;
          created_at: string;
          deleted_at: string | null;
          id: string;
          name: string;
          position: number;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          archived_at?: string | null;
          color: string;
          created_at?: string;
          deleted_at?: string | null;
          id?: string;
          name: string;
          position?: number;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          archived_at?: string | null;
          color?: string;
          created_at?: string;
          deleted_at?: string | null;
          id?: string;
          name?: string;
          position?: number;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      day_types: {
        Row: {
          color: string;
          created_at: string;
          deleted_at: string | null;
          id: string;
          name: string;
          position: number;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          color: string;
          created_at?: string;
          deleted_at?: string | null;
          id?: string;
          name: string;
          position?: number;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          color?: string;
          created_at?: string;
          deleted_at?: string | null;
          id?: string;
          name?: string;
          position?: number;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      days: {
        Row: {
          created_at: string;
          date: string;
          day_type_id: string | null;
          done_count: number;
          note: string | null;
          total_count: number;
          updated_at: string;
          user_id: string;
          win: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          date: string;
          day_type_id?: string | null;
          done_count?: number;
          note?: string | null;
          total_count?: number;
          updated_at?: string;
          user_id?: string;
          win?: string | null;
        };
        Update: {
          created_at?: string;
          date?: string;
          day_type_id?: string | null;
          done_count?: number;
          note?: string | null;
          total_count?: number;
          updated_at?: string;
          user_id?: string;
          win?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "days_user_id_day_type_id_fkey";
            columns: ["user_id", "day_type_id"];
            isOneToOne: false;
            referencedRelation: "day_types";
            referencedColumns: ["user_id", "id"];
          },
        ];
      };
      habit_checks: {
        Row: {
          created_at: string;
          date: string;
          done_at: string;
          habit_id: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          date: string;
          done_at?: string;
          habit_id: string;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          created_at?: string;
          date?: string;
          done_at?: string;
          habit_id?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "habit_checks_user_id_habit_id_fkey";
            columns: ["user_id", "habit_id"];
            isOneToOne: false;
            referencedRelation: "habits";
            referencedColumns: ["user_id", "id"];
          },
        ];
      };
      habits: {
        Row: {
          archived_at: string | null;
          area_id: string;
          auto_rule: Json | null;
          created_at: string;
          day_type_ids: string[] | null;
          deleted_at: string | null;
          id: string;
          position: number;
          time_of_day: string | null;
          title: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          archived_at?: string | null;
          area_id: string;
          auto_rule?: Json | null;
          created_at?: string;
          day_type_ids?: string[] | null;
          deleted_at?: string | null;
          id?: string;
          position?: number;
          time_of_day?: string | null;
          title: string;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          archived_at?: string | null;
          area_id?: string;
          auto_rule?: Json | null;
          created_at?: string;
          day_type_ids?: string[] | null;
          deleted_at?: string | null;
          id?: string;
          position?: number;
          time_of_day?: string | null;
          title?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "habits_user_id_area_id_fkey";
            columns: ["user_id", "area_id"];
            isOneToOne: false;
            referencedRelation: "areas";
            referencedColumns: ["user_id", "id"];
          },
        ];
      };
      profiles: {
        Row: {
          background: string;
          created_at: string;
          custom_color: string | null;
          display_name: string | null;
          id: string;
          palette: string;
          sky_glow: string;
          text_size: string;
          theme: string;
          timezone: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          background?: string;
          created_at?: string;
          custom_color?: string | null;
          display_name?: string | null;
          id: string;
          palette?: string;
          sky_glow?: string;
          text_size?: string;
          theme?: string;
          timezone?: string;
          updated_at?: string;
        };
        Update: {
          background?: string;
          created_at?: string;
          custom_color?: string | null;
          display_name?: string | null;
          id?: string;
          palette?: string;
          sky_glow?: string;
          text_size?: string;
          theme?: string;
          timezone?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      tasks: {
        Row: {
          area_id: string | null;
          carry_over: boolean;
          created_at: string;
          date: string | null;
          deleted_at: string | null;
          done_at: string | null;
          id: string;
          time: string | null;
          title: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          area_id?: string | null;
          carry_over?: boolean;
          created_at?: string;
          date?: string | null;
          deleted_at?: string | null;
          done_at?: string | null;
          id?: string;
          time?: string | null;
          title: string;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          area_id?: string | null;
          carry_over?: boolean;
          created_at?: string;
          date?: string | null;
          deleted_at?: string | null;
          done_at?: string | null;
          id?: string;
          time?: string | null;
          title?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "tasks_user_id_area_id_fkey";
            columns: ["user_id", "area_id"];
            isOneToOne: false;
            referencedRelation: "areas";
            referencedColumns: ["user_id", "id"];
          },
        ];
      };
      tracker_logs: {
        Row: {
          created_at: string;
          date: string;
          tracker_id: string;
          updated_at: string;
          user_id: string;
          value: number;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          date: string;
          tracker_id: string;
          updated_at?: string;
          user_id?: string;
          value: number;
        };
        Update: {
          created_at?: string;
          date?: string;
          tracker_id?: string;
          updated_at?: string;
          user_id?: string;
          value?: number;
        };
        Relationships: [
          {
            foreignKeyName: "tracker_logs_user_id_tracker_id_fkey";
            columns: ["user_id", "tracker_id"];
            isOneToOne: false;
            referencedRelation: "trackers";
            referencedColumns: ["user_id", "id"];
          },
        ];
      };
      trackers: {
        Row: {
          archived_at: string | null;
          created_at: string;
          deleted_at: string | null;
          id: string;
          kind: string;
          name: string;
          position: number;
          start_date: string;
          unit: string | null;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          archived_at?: string | null;
          created_at?: string;
          deleted_at?: string | null;
          id?: string;
          kind: string;
          name: string;
          position?: number;
          start_date: string;
          unit?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          archived_at?: string | null;
          created_at?: string;
          deleted_at?: string | null;
          id?: string;
          kind?: string;
          name?: string;
          position?: number;
          start_date?: string;
          unit?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      resolve_api_key: { Args: { p_key_hash: string }; Returns: string };
      seed_starter_planner: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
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
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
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
  public: {
    Enums: {},
  },
} as const;
