export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      chats: {
        Row: {
          client_id: number;
          created_at: string;
          id: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          client_id: number;
          created_at?: string;
          id?: string;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          client_id?: number;
          created_at?: string;
          id?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      daily_quests: {
        Row: {
          ai_generated: boolean;
          created_at: string;
          day: string;
          ends_at: string;
          plan: Json;
          starts_at: string;
          time_zone: string;
          user_id: string;
        };
        Insert: {
          ai_generated?: boolean;
          created_at?: string;
          day: string;
          ends_at: string;
          plan: Json;
          starts_at: string;
          time_zone: string;
          user_id: string;
        };
        Update: {
          ai_generated?: boolean;
          created_at?: string;
          day?: string;
          ends_at?: string;
          plan?: Json;
          starts_at?: string;
          time_zone?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      food_logs: {
        Row: {
          amount: number | null;
          carbs: number | null;
          created_at: string;
          day: string;
          fat: number | null;
          food_id: string | null;
          id: string;
          kcal: number;
          log_id: number;
          meal: string;
          name: string;
          portion: string | null;
          position: number;
          protein: number | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          amount?: number | null;
          carbs?: number | null;
          created_at?: string;
          day?: string;
          fat?: number | null;
          food_id?: string | null;
          id?: string;
          kcal: number;
          log_id: number;
          meal: string;
          name: string;
          portion?: string | null;
          position?: number;
          protein?: number | null;
          user_id?: string;
        };
        Update: {
          amount?: number | null;
          carbs?: number | null;
          created_at?: string;
          day?: string;
          fat?: number | null;
          food_id?: string | null;
          id?: string;
          kcal?: number;
          log_id?: number;
          meal?: string;
          name?: string;
          portion?: string | null;
          position?: number;
          protein?: number | null;
          user_id?: string;
        };
        Relationships: [];
      };
      foods: {
        Row: {
          also: string[];
          carbs: number;
          fat: number;
          id: string;
          kcal: number;
          name: string;
          names: NonNullable<Json>;
          portion: string;
          position: number;
          protein: number;
          source: NonNullable<Json>;
        };
        ComputedFields: never;
        Insert: {
          also?: string[];
          carbs: number;
          fat: number;
          id: string;
          kcal: number;
          name: string;
          names: NonNullable<Json>;
          portion: string;
          position: number;
          protein: number;
          source: NonNullable<Json>;
        };
        Update: {
          also?: string[];
          carbs?: number;
          fat?: number;
          id?: string;
          kcal?: number;
          name?: string;
          names?: NonNullable<Json>;
          portion?: string;
          position?: number;
          protein?: number;
          source?: NonNullable<Json>;
        };
        Relationships: [];
      };
      messages: {
        Row: {
          chat_id: string;
          client_id: number;
          created_at: string;
          failed: boolean;
          id: string;
          lang: string;
          meal: Json | null;
          sender: string;
          text: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          chat_id: string;
          client_id: number;
          created_at?: string;
          failed?: boolean;
          id?: string;
          lang: string;
          meal?: Json | null;
          sender: string;
          text: string;
          user_id?: string;
        };
        Update: {
          chat_id?: string;
          client_id?: number;
          created_at?: string;
          failed?: boolean;
          id?: string;
          lang?: string;
          meal?: Json | null;
          sender?: string;
          text?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "messages_chat_id_fkey";
            columns: ["chat_id"];
            isOneToOne: false;
            referencedRelation: "chats";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          activities: NonNullable<Json>;
          company: string[];
          created_at: string;
          distance_unit: string;
          experience: string;
          goals: string[];
          height_cm: number | null;
          home_lat: number | null;
          home_lng: number | null;
          houses: number;
          id: string;
          injuries: string;
          language: string;
          level: number;
          name: string;
          places: string[];
          times: string[];
          time_zone: string | null;
          updated_at: string;
          weight_kg: number | null;
          weight_unit: string;
          xp: number;
        };
        ComputedFields: never;
        Insert: {
          activities?: NonNullable<Json>;
          company?: string[];
          created_at?: string;
          distance_unit?: string;
          experience?: string;
          goals?: string[];
          height_cm?: number | null;
          home_lat?: number | null;
          home_lng?: number | null;
          houses?: number;
          id: string;
          injuries?: string;
          language?: string;
          level?: number;
          name?: string;
          places?: string[];
          times?: string[];
          time_zone?: string | null;
          updated_at?: string;
          weight_kg?: number | null;
          weight_unit?: string;
          xp?: number;
        };
        Update: {
          activities?: NonNullable<Json>;
          company?: string[];
          created_at?: string;
          distance_unit?: string;
          experience?: string;
          goals?: string[];
          height_cm?: number | null;
          home_lat?: number | null;
          home_lng?: number | null;
          houses?: number;
          id?: string;
          injuries?: string;
          language?: string;
          level?: number;
          name?: string;
          places?: string[];
          times?: string[];
          time_zone?: string | null;
          updated_at?: string;
          weight_kg?: number | null;
          weight_unit?: string;
          xp?: number;
        };
        Relationships: [];
      };
      quest_logs: {
        Row: {
          demo: boolean;
          finished_at: string;
          id: number;
          name: string;
          quest: string;
          user_id: string;
          xp: number;
        };
        ComputedFields: never;
        Insert: {
          demo?: boolean;
          finished_at: string;
          id: number;
          name: string;
          quest: string;
          user_id?: string;
          xp: number;
        };
        Update: {
          demo?: boolean;
          finished_at?: string;
          id?: number;
          name?: string;
          quest?: string;
          user_id?: string;
          xp?: number;
        };
        Relationships: [];
      };
      usda_foods: {
        Row: {
          carbs: number;
          fat: number;
          id: number;
          kcal: number;
          name: string;
          protein: number;
        };
        ComputedFields: never;
        Insert: {
          carbs: number;
          fat: number;
          id: number;
          kcal: number;
          name: string;
          protein: number;
        };
        Update: {
          carbs?: number;
          fat?: number;
          id?: number;
          kcal?: number;
          name?: string;
          protein?: number;
        };
        Relationships: [];
      };
      water_logs: {
        Row: {
          day: string;
          glasses: number;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          day?: string;
          glasses?: number;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          day?: string;
          glasses?: number;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      workout_logs: {
        Row: {
          exercises: NonNullable<Json>;
          finished_at: string;
          id: number;
          seconds: number;
          title: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          exercises: NonNullable<Json>;
          finished_at: string;
          id: number;
          seconds: number;
          title: string;
          user_id?: string;
        };
        Update: {
          exercises?: NonNullable<Json>;
          finished_at?: string;
          id?: number;
          seconds?: number;
          title?: string;
          user_id?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      prepare_llm_daily_quest: { Args: { p_user: string }; Returns: Json };
      due_llm_quest_users: { Args: { p_limit: number }; Returns: { user_id: string }[] };
      save_daily_quest: {
        Args: { p_user: string; p_day: string; p_expected: Json; p_plan: Json; p_completed: string[]; p_regenerate: boolean };
        Returns: Json;
      };
      ensure_daily_quests: { Args: { p_time_zone: string }; Returns: Json };
      regenerate_daily_quests: { Args: { p_time_zone: string; p_completed: string[] }; Returns: Json };
      clear_daily_quests: { Args: Record<PropertyKey, never>; Returns: undefined };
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
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {},
  },
} as const;
