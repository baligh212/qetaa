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
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      categories: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          name_ar: string
          name_en: string | null
          parent_id: string | null
          scope: string
          slug: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          name_ar: string
          name_en?: string | null
          parent_id?: string | null
          scope: string
          slug: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          name_ar?: string
          name_en?: string | null
          parent_id?: string | null
          scope?: string
          slug?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "categories_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      inventory_levels: {
        Row: {
          id: string
          location_code: string
          product_id: string
          quantity: number
          reserved_quantity: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          location_code?: string
          product_id: string
          quantity?: number
          reserved_quantity?: number
          updated_at?: string
        }
        Update: {
          id?: string
          location_code?: string
          product_id?: string
          quantity?: number
          reserved_quantity?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "inventory_levels_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      order_items: {
        Row: {
          created_at: string
          currency_code: string
          id: string
          line_total: number
          order_id: string
          part_number_snapshot: string | null
          product_id: string | null
          product_title_snapshot: string
          quantity: number
          seller_id: string | null
          unit_price: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          currency_code: string
          id?: string
          line_total: number
          order_id: string
          part_number_snapshot?: string | null
          product_id?: string | null
          product_title_snapshot: string
          quantity: number
          seller_id?: string | null
          unit_price: number
        }
        Update: {
          created_at?: string
          currency_code?: string
          id?: string
          line_total?: number
          order_id?: string
          part_number_snapshot?: string | null
          product_id?: string | null
          product_title_snapshot?: string
          quantity?: number
          seller_id?: string | null
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "seller_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          created_at: string
          currency_code: string
          customer_id: string
          customer_note: string | null
          delivery_fee: number
          id: string
          shipping_address: NonNullable<Json>
          status: string
          subtotal: number
          total: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          currency_code: string
          customer_id: string
          customer_note?: string | null
          delivery_fee?: number
          id?: string
          shipping_address?: NonNullable<Json>
          status?: string
          subtotal: number
          total: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          currency_code?: string
          customer_id?: string
          customer_note?: string | null
          delivery_fee?: number
          id?: string
          shipping_address?: NonNullable<Json>
          status?: string
          subtotal?: number
          total?: number
          updated_at?: string
        }
        Relationships: []
      }
      phone_compatibilities: {
        Row: {
          created_at: string
          id: string
          manufacturer: string
          model: string
          notes: string | null
          product_id: string
          variant: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          manufacturer: string
          model: string
          notes?: string | null
          product_id: string
          variant?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          manufacturer?: string
          model?: string
          notes?: string | null
          product_id?: string
          variant?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "phone_compatibilities_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_part_numbers: {
        Row: {
          created_at: string
          id: string
          normalized_part_number: string
          number_type: string
          part_number: string
          product_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          normalized_part_number: string
          number_type?: string
          part_number: string
          product_id: string
        }
        Update: {
          created_at?: string
          id?: string
          normalized_part_number?: string
          number_type?: string
          part_number?: string
          product_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_part_numbers_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_prices: {
        Row: {
          amount: number
          created_at: string
          currency_code: string
          id: string
          is_active: boolean
          product_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          currency_code: string
          id?: string
          is_active?: boolean
          product_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          currency_code?: string
          id?: string
          is_active?: boolean
          product_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_prices_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          brand: string | null
          category_id: string
          condition: string
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          image_url: string | null
          is_demo: boolean
          seller_id: string | null
          sku: string | null
          status: string
          title_ar: string
          title_en: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          brand?: string | null
          category_id: string
          condition?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          image_url?: string | null
          is_demo?: boolean
          seller_id?: string | null
          sku?: string | null
          status?: string
          title_ar: string
          title_en?: string | null
          updated_at?: string
        }
        Update: {
          brand?: string | null
          category_id?: string
          condition?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          image_url?: string | null
          is_demo?: boolean
          seller_id?: string | null
          sku?: string | null
          status?: string
          title_ar?: string
          title_en?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "seller_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string | null
          phone_e164: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name?: string | null
          phone_e164?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          display_name?: string | null
          phone_e164?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      seller_private_details: {
        Row: {
          contact_email: string | null
          contact_phone: string | null
          created_at: string
          legal_name: string | null
          seller_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string
          legal_name?: string | null
          seller_id: string
          updated_at?: string
        }
        Update: {
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string
          legal_name?: string | null
          seller_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "seller_private_details_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: true
            referencedRelation: "seller_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      seller_profiles: {
        Row: {
          city: string
          contact_phone: string | null
          created_at: string
          display_name: string
          id: string
          legal_name: string | null
          owner_user_id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          city?: string
          contact_phone?: string | null
          created_at?: string
          display_name: string
          id?: string
          legal_name?: string | null
          owner_user_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          city?: string
          contact_phone?: string | null
          created_at?: string
          display_name?: string
          id?: string
          legal_name?: string | null
          owner_user_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      sourcing_quotes: {
        Row: {
          amount: number
          created_at: string
          currency_code: string
          id: string
          notes: string | null
          product_id: string | null
          quantity_available: number
          request_id: string
          seller_id: string
          status: string
          valid_until: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          currency_code: string
          id?: string
          notes?: string | null
          product_id?: string | null
          quantity_available?: number
          request_id: string
          seller_id: string
          status?: string
          valid_until?: string | null
        }
        Update: {
          amount?: number
          created_at?: string
          currency_code?: string
          id?: string
          notes?: string | null
          product_id?: string | null
          quantity_available?: number
          request_id?: string
          seller_id?: string
          status?: string
          valid_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sourcing_quotes_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sourcing_quotes_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "sourcing_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sourcing_quotes_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "seller_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      sourcing_request_attachments: {
        Row: {
          created_at: string
          file_size_bytes: number
          id: string
          kind: string
          mime_type: string
          owner_user_id: string
          request_id: string
          storage_path: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          file_size_bytes: number
          id?: string
          kind: string
          mime_type: string
          owner_user_id: string
          request_id: string
          storage_path: string
        }
        Update: {
          created_at?: string
          file_size_bytes?: number
          id?: string
          kind?: string
          mime_type?: string
          owner_user_id?: string
          request_id?: string
          storage_path?: string
        }
        Relationships: []
      }
      sourcing_request_contacts: {
        Row: {
          contact_name: string | null
          created_at: string
          email: string | null
          phone_e164: string
          request_id: string
        }
        ComputedFields: never
        Insert: {
          contact_name?: string | null
          created_at?: string
          email?: string | null
          phone_e164: string
          request_id: string
        }
        Update: {
          contact_name?: string | null
          created_at?: string
          email?: string | null
          phone_e164?: string
          request_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sourcing_request_contacts_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: true
            referencedRelation: "sourcing_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      sourcing_requests: {
        Row: {
          category_id: string | null
          city: string
          created_at: string
          customer_id: string
          description: string | null
          id: string
          part_name: string
          part_number: string | null
          phone_manufacturer: string | null
          phone_model: string | null
          scope: string
          status: string
          updated_at: string
          vehicle_engine: string | null
          vehicle_make: string | null
          vehicle_model: string | null
          vehicle_year: number | null
        }
        ComputedFields: never
        Insert: {
          category_id?: string | null
          city?: string
          created_at?: string
          customer_id: string
          description?: string | null
          id?: string
          part_name: string
          part_number?: string | null
          phone_manufacturer?: string | null
          phone_model?: string | null
          scope: string
          status?: string
          updated_at?: string
          vehicle_engine?: string | null
          vehicle_make?: string | null
          vehicle_model?: string | null
          vehicle_year?: number | null
        }
        Update: {
          category_id?: string | null
          city?: string
          created_at?: string
          customer_id?: string
          description?: string | null
          id?: string
          part_name?: string
          part_number?: string | null
          phone_manufacturer?: string | null
          phone_model?: string | null
          scope?: string
          status?: string
          updated_at?: string
          vehicle_engine?: string | null
          vehicle_make?: string | null
          vehicle_model?: string | null
          vehicle_year?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "sourcing_requests_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      vehicle_fitments: {
        Row: {
          created_at: string
          engine_code: string | null
          id: string
          make: string
          model: string
          notes: string | null
          product_id: string
          trim: string | null
          year_end: number | null
          year_start: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          engine_code?: string | null
          id?: string
          make: string
          model: string
          notes?: string | null
          product_id: string
          trim?: string | null
          year_end?: number | null
          year_start?: number | null
        }
        Update: {
          created_at?: string
          engine_code?: string | null
          id?: string
          make?: string
          model?: string
          notes?: string | null
          product_id?: string
          trim?: string | null
          year_end?: number | null
          year_start?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "vehicle_fitments_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      create_customer_order: {
        Args: { p_items: Json; p_currency_code: string; p_shipping_address: Json; p_customer_note?: string | null }
        Returns: string
      }
      admin_update_order_status: {
        Args: { p_order_id: string; p_new_status: string }
        Returns: undefined
      }
      is_platform_admin: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }

      register_seller: {
        Args: {
          p_display_name: string
          p_city: string
          p_legal_name: string
          p_contact_phone: string
          p_contact_email: string
        }
        Returns: string
      }
      accept_sourcing_quote: {
        Args: { p_quote_id: string }
        Returns: string
      }
      seller_update_order_status: {
        Args: { p_order_id: string; p_new_status: string }
        Returns: undefined
      }
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
