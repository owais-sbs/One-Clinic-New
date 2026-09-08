-- Migration: Add prefix and case_about columns to customers
-- Created: 2026-08-08

ALTER TABLE "doctor_booking_system"."customers" ADD COLUMN IF NOT EXISTS "prefix" character varying(20);
ALTER TABLE "doctor_booking_system"."customers" ADD COLUMN IF NOT EXISTS "case_about" text;
