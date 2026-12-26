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
      graphql: { Args: { extensions?: Json; operationName?: string; query?: string; variables?: Json }; Returns: Json };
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
      book_holdings: {
        Row: {
          item_id: string;
          lib_code: string;
          rank: number;
        };
        ComputedFields: never;
        Insert: {
          item_id: string;
          lib_code: string;
          rank: number;
        };
        Update: {
          item_id?: string;
          lib_code?: string;
          rank?: number;
        };
        Relationships: [
          {
            foreignKeyName: "book_holdings_item_id_fkey";
            columns: ["item_id"];
            isOneToOne: false;
            referencedRelation: "items";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "book_holdings_lib_code_fkey";
            columns: ["lib_code"];
            isOneToOne: false;
            referencedRelation: "libraries";
            referencedColumns: ["lib_code"];
          },
        ];
      };
      collect_runs: {
        Row: {
          call_issues: NonNullable<Json>;
          error: string | null;
          finished_at: string | null;
          free: number;
          id: number;
          inserted: number;
          marked_ended: number;
          marked_gone: number;
          received: number;
          rejected: NonNullable<Json>;
          source_id: string;
          started_at: string;
          unclear_fees: string[];
          updated: number;
        };
        ComputedFields: never;
        Insert: {
          call_issues?: NonNullable<Json>;
          error?: string | null;
          finished_at?: string | null;
          free?: number;
          id?: never;
          inserted?: number;
          marked_ended?: number;
          marked_gone?: number;
          received?: number;
          rejected?: NonNullable<Json>;
          source_id: string;
          started_at: string;
          unclear_fees?: string[];
          updated?: number;
        };
        Update: {
          call_issues?: NonNullable<Json>;
          error?: string | null;
          finished_at?: string | null;
          free?: number;
          id?: never;
          inserted?: number;
          marked_ended?: number;
          marked_gone?: number;
          received?: number;
          rejected?: NonNullable<Json>;
          source_id?: string;
          started_at?: string;
          unclear_fees?: string[];
          updated?: number;
        };
        Relationships: [
          {
            foreignKeyName: "collect_runs_source_id_fkey";
            columns: ["source_id"];
            isOneToOne: false;
            referencedRelation: "sources";
            referencedColumns: ["id"];
          },
        ];
      };
      consents: {
        Row: {
          agreed_at: string;
          terms_version: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          agreed_at?: string;
          terms_version: string;
          user_id: string;
        };
        Update: {
          agreed_at?: string;
          terms_version?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      items: {
        Row: {
          address: string | null;
          apply_ends_on: string | null;
          category: Database["public"]["Enums"]["category"];
          check_failures: number;
          check_has_title: boolean;
          check_reason: string | null;
          checked_on: string | null;
          conditions: string[];
          creator_text: string | null;
          ends_on: string | null;
          first_seen_at: string;
          free_basis: string;
          holding_sido_codes: string[];
          holding_sigungu_codes: string[];
          id: string;
          image_license: string | null;
          image_url: string | null;
          is_nationwide: boolean;
          is_online: boolean;
          last_seen_at: string;
          lat: number | null;
          listed_on: string;
          lng: number | null;
          original_site: string;
          original_url: string;
          period_unclear: boolean;
          place_name: string | null;
          raw: NonNullable<Json>;
          save_count: number;
          sido_code: string | null;
          sigungu_code: string | null;
          source_id: string;
          source_item_id: string;
          starts_on: string | null;
          status: Database["public"]["Enums"]["item_status"];
          target_text: string | null;
          time_text: string | null;
          title: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          address?: string | null;
          apply_ends_on?: string | null;
          category: Database["public"]["Enums"]["category"];
          check_failures?: number;
          check_has_title?: boolean;
          check_reason?: string | null;
          checked_on?: string | null;
          conditions?: string[];
          creator_text?: string | null;
          ends_on?: string | null;
          first_seen_at?: string;
          free_basis: string;
          holding_sido_codes?: string[];
          holding_sigungu_codes?: string[];
          id?: string;
          image_license?: string | null;
          image_url?: string | null;
          is_nationwide?: boolean;
          is_online?: boolean;
          last_seen_at?: string;
          lat?: number | null;
          listed_on: string;
          lng?: number | null;
          original_site: string;
          original_url: string;
          period_unclear?: boolean;
          place_name?: string | null;
          raw: NonNullable<Json>;
          save_count?: number;
          sido_code?: string | null;
          sigungu_code?: string | null;
          source_id: string;
          source_item_id: string;
          starts_on?: string | null;
          status?: Database["public"]["Enums"]["item_status"];
          target_text?: string | null;
          time_text?: string | null;
          title: string;
          updated_at?: string;
        };
        Update: {
          address?: string | null;
          apply_ends_on?: string | null;
          category?: Database["public"]["Enums"]["category"];
          check_failures?: number;
          check_has_title?: boolean;
          check_reason?: string | null;
          checked_on?: string | null;
          conditions?: string[];
          creator_text?: string | null;
          ends_on?: string | null;
          first_seen_at?: string;
          free_basis?: string;
          holding_sido_codes?: string[];
          holding_sigungu_codes?: string[];
          id?: string;
          image_license?: string | null;
          image_url?: string | null;
          is_nationwide?: boolean;
          is_online?: boolean;
          last_seen_at?: string;
          lat?: number | null;
          listed_on?: string;
          lng?: number | null;
          original_site?: string;
          original_url?: string;
          period_unclear?: boolean;
          place_name?: string | null;
          raw?: NonNullable<Json>;
          save_count?: number;
          sido_code?: string | null;
          sigungu_code?: string | null;
          source_id?: string;
          source_item_id?: string;
          starts_on?: string | null;
          status?: Database["public"]["Enums"]["item_status"];
          target_text?: string | null;
          time_text?: string | null;
          title?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "items_sigungu_code_fkey";
            columns: ["sigungu_code"];
            isOneToOne: false;
            referencedRelation: "regions";
            referencedColumns: ["sigungu_code"];
          },
          {
            foreignKeyName: "items_source_id_fkey";
            columns: ["source_id"];
            isOneToOne: false;
            referencedRelation: "sources";
            referencedColumns: ["id"];
          },
        ];
      };
      libraries: {
        Row: {
          check_failures: number;
          checked_on: string | null;
          homepage: string;
          homepage_dead: boolean;
          last_seen_at: string;
          lib_code: string;
          name: string;
          sido_code: string;
          sigungu_code: string;
          source_homepage: string | null;
        };
        ComputedFields: never;
        Insert: {
          check_failures?: number;
          checked_on?: string | null;
          homepage: string;
          homepage_dead?: boolean;
          last_seen_at?: string;
          lib_code: string;
          name: string;
          sido_code: string;
          sigungu_code: string;
          source_homepage?: string | null;
        };
        Update: {
          check_failures?: number;
          checked_on?: string | null;
          homepage?: string;
          homepage_dead?: boolean;
          last_seen_at?: string;
          lib_code?: string;
          name?: string;
          sido_code?: string;
          sigungu_code?: string;
          source_homepage?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "libraries_sigungu_code_fkey";
            columns: ["sigungu_code"];
            isOneToOne: false;
            referencedRelation: "regions";
            referencedColumns: ["sigungu_code"];
          },
        ];
      };
      regions: {
        Row: {
          aliases: string[];
          sido_code: string;
          sido_name: string;
          sigungu_code: string;
          sigungu_name: string;
        };
        ComputedFields: never;
        Insert: {
          aliases?: string[];
          sido_code: string;
          sido_name: string;
          sigungu_code: string;
          sigungu_name: string;
        };
        Update: {
          aliases?: string[];
          sido_code?: string;
          sido_name?: string;
          sigungu_code?: string;
          sigungu_name?: string;
        };
        Relationships: [];
      };
      saves: {
        Row: {
          created_at: string;
          item_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          item_id: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          item_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "saves_item_id_fkey";
            columns: ["item_id"];
            isOneToOne: false;
            referencedRelation: "items";
            referencedColumns: ["id"];
          },
        ];
      };
      search_cache: {
        Row: {
          created_at: string;
          key: string;
          last_used_at: string;
          normalized: string;
          result: NonNullable<Json>;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          key: string;
          last_used_at?: string;
          normalized: string;
          result: NonNullable<Json>;
        };
        Update: {
          created_at?: string;
          key?: string;
          last_used_at?: string;
          normalized?: string;
          result?: NonNullable<Json>;
        };
        Relationships: [];
      };
      source_cursors: {
        Row: {
          last_success_at: string | null;
          last_success_count: number | null;
          list_lap_started_at: string | null;
          list_page: number | null;
          list_prev_lap_started_at: string | null;
          next_page: string | null;
          source_id: string;
        };
        ComputedFields: never;
        Insert: {
          last_success_at?: string | null;
          last_success_count?: number | null;
          list_lap_started_at?: string | null;
          list_page?: number | null;
          list_prev_lap_started_at?: string | null;
          next_page?: string | null;
          source_id: string;
        };
        Update: {
          last_success_at?: string | null;
          last_success_count?: number | null;
          list_lap_started_at?: string | null;
          list_page?: number | null;
          list_prev_lap_started_at?: string | null;
          next_page?: string | null;
          source_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "source_cursors_source_id_fkey";
            columns: ["source_id"];
            isOneToOne: true;
            referencedRelation: "sources";
            referencedColumns: ["id"];
          },
        ];
      };
      sources: {
        Row: {
          credit: string;
          enabled: boolean;
          id: string;
          name: string;
        };
        ComputedFields: never;
        Insert: {
          credit: string;
          enabled?: boolean;
          id: string;
          name: string;
        };
        Update: {
          credit?: string;
          enabled?: boolean;
          id?: string;
          name?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      book_holding_summary: {
        Args: { p_item_ids: string[]; p_sido?: string; p_sigungu?: string };
        Returns: {
          homepage: string;
          item_id: string;
          name: string;
          total: number;
        }[];
      };
      book_holdings_by_region: {
        Args: { p_item_ids: string[]; p_regions: string[] };
        Returns: {
          holdings: Json;
          item_id: string;
        }[];
      };
      job_title_key: { Args: { sido_name: string; sigungu_name: string; title: string }; Returns: string };
      mark_duplicates: { Args: Record<PropertyKey, never>; Returns: undefined };
      refresh_book_links: { Args: Record<PropertyKey, never>; Returns: number };
      search_cache_prune: { Args: Record<PropertyKey, never>; Returns: undefined };
      search_cache_recall: { Args: { p_key: string }; Returns: Json };
      search_cache_remember: { Args: { p_key: string; p_normalized: string; p_result: Json }; Returns: undefined };
      search_items: {
        Args: { p_in_title?: boolean; p_terms: string[] };
        Returns: {
          address: string | null;
          apply_ends_on: string | null;
          category: Database["public"]["Enums"]["category"];
          check_failures: number;
          check_has_title: boolean;
          check_reason: string | null;
          checked_on: string | null;
          conditions: string[];
          creator_text: string | null;
          ends_on: string | null;
          first_seen_at: string;
          free_basis: string;
          holding_sido_codes: string[];
          holding_sigungu_codes: string[];
          id: string;
          image_license: string | null;
          image_url: string | null;
          is_nationwide: boolean;
          is_online: boolean;
          last_seen_at: string;
          lat: number | null;
          listed_on: string;
          lng: number | null;
          original_site: string;
          original_url: string;
          period_unclear: boolean;
          place_name: string | null;
          raw: NonNullable<Json>;
          save_count: number;
          sido_code: string | null;
          sigungu_code: string | null;
          source_id: string;
          source_item_id: string;
          starts_on: string | null;
          status: Database["public"]["Enums"]["item_status"];
          target_text: string | null;
          time_text: string | null;
          title: string;
          updated_at: string;
        }[];
        SetofOptions: {
          from: "*";
          to: "items";
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
      sync_book_holdings: {
        Args: {
          p_active: string[];
          p_holdings: Json;
          p_libraries: Json;
          p_next?: string;
          p_source_id: string;
          p_visited: string[];
        };
        Returns: number;
      };
      sync_library_list: {
        Args: { p_from: number; p_libraries: Json; p_next?: number; p_source_id: string };
        Returns: string[];
      };
      unjoined_users: {
        Args: { idle: string };
        Returns: {
          user_id: string;
        }[];
      };
    };
    Enums: {
      category: "study" | "book" | "movie" | "exhibition" | "education" | "job" | "cooking" | "sports" | "travel";
      item_status: "visible" | "hidden" | "ended" | "gone" | "duplicate" | "flagged";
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      category: ["study", "book", "movie", "exhibition", "education", "job", "cooking", "sports", "travel"],
      item_status: ["visible", "hidden", "ended", "gone", "duplicate", "flagged"],
    },
  },
} as const;
