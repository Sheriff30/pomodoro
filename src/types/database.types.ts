export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  pomodoro: {
    Tables: {
      room_people: {
        Row: {
          code: string;
          user_id: string;
          name: string;
          doing: string;
          came_at: string;
          seen_at: string;
        };
        Insert: {
          code: string;
          user_id?: string;
          name: string;
          doing?: string;
          came_at?: string;
          seen_at?: string;
        };
        Update: {
          code?: string;
          user_id?: string;
          name?: string;
          doing?: string;
          came_at?: string;
          seen_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'room_people_code_fkey';
            columns: ['code'];
            isOneToOne: false;
            referencedRelation: 'rooms';
            referencedColumns: ['code'];
          },
        ];
      };
      rooms: {
        Row: {
          code: string;
          owner: string;
          phase: 'pomodoro' | 'short' | 'long';
          total_ms: number;
          left_ms: number;
          ends_at: string | null;
          rounds: number;
          pomodoro: number;
          short: number;
          long: number;
          version: number;
          used_at: string;
        };
        Insert: {
          code: string;
          owner: string;
          phase?: 'pomodoro' | 'short' | 'long';
          total_ms: number;
          left_ms: number;
          ends_at?: string | null;
          rounds?: number;
          pomodoro: number;
          short: number;
          long: number;
          version?: number;
          used_at?: string;
        };
        Update: {
          code?: string;
          owner?: string;
          phase?: 'pomodoro' | 'short' | 'long';
          total_ms?: number;
          left_ms?: number;
          ends_at?: string | null;
          rounds?: number;
          pomodoro?: number;
          short?: number;
          long?: number;
          version?: number;
          used_at?: string;
        };
        Relationships: [];
      };
      sessions: {
        Row: {
          user_id: string;
          ended_at: string;
          minutes: number;
          task_id: string | null;
        };
        Insert: {
          user_id?: string;
          ended_at: string;
          minutes: number;
          task_id?: string | null;
        };
        Update: {
          user_id?: string;
          ended_at?: string;
          minutes?: number;
          task_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'sessions_task_id_fkey';
            columns: ['task_id'];
            isOneToOne: false;
            referencedRelation: 'tasks';
            referencedColumns: ['id'];
          },
        ];
      };
      settings: {
        Row: {
          user_id: string;
          pomodoro: number;
          short: number;
          long: number;
          font: 'sans' | 'serif' | 'mono';
          color: 'red' | 'cyan' | 'purple';
          auto: boolean;
          sound: boolean;
        };
        Insert: {
          user_id?: string;
          pomodoro?: number;
          short?: number;
          long?: number;
          font?: 'sans' | 'serif' | 'mono';
          color?: 'red' | 'cyan' | 'purple';
          auto?: boolean;
          sound?: boolean;
        };
        Update: {
          user_id?: string;
          pomodoro?: number;
          short?: number;
          long?: number;
          font?: 'sans' | 'serif' | 'mono';
          color?: 'red' | 'cyan' | 'purple';
          auto?: boolean;
          sound?: boolean;
        };
        Relationships: [];
      };
      tasks: {
        Row: {
          id: string;
          user_id: string;
          title: string;
          estimate: number;
          done_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          title: string;
          estimate?: number;
          done_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          title?: string;
          estimate?: number;
          done_at?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      move_room: {
        Args: {
          p_code: string;
          p_version: number;
          p_phase: string;
          p_total: number;
          p_left: number;
          p_runs: boolean;
          p_rounds: number;
        };
        Returns: undefined;
      };
      open_room: {
        Args: { p_pomodoro: number; p_short: number; p_long: number };
        Returns: string;
      };
      start: {
        Args: { p_lang: string };
        Returns: undefined;
      };
      visit_room: {
        Args: { p_code: string; p_name: string; p_doing: string };
        Returns: Json;
      };
    };
    Enums: Record<never, never>;
    CompositeTypes: Record<never, never>;
  };
};
