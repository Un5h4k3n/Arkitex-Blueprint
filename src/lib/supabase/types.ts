export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export interface Database {
  public: {
    Tables: {
      [key: string]: {
        Row: any;
        Insert: any;
        Update: any;
      };
      companies: { Row: any; Insert: any; Update: any };
      projects: { Row: any; Insert: any; Update: any };
      stakeholders: { Row: any; Insert: any; Update: any };
      departments: { Row: any; Insert: any; Update: any };
      users: { Row: any; Insert: any; Update: any };
    };
    Views: Record<string, any>;
    Functions: Record<string, any>;
    Enums: Record<string, any>;
  };
}