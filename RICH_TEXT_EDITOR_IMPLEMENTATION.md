# Rich Text Editor Implementation for Prescriptions

## Overview
Added a rich text editor to the prescription forms that allows formatting text with bold, italic, underline, colors, and lists. The formatting is preserved in the generated PDF.

## Changes Made

### 1. Installed Dependencies
- `@tiptap/react` - React wrapper for Tiptap editor
- `@tiptap/starter-kit` - Basic editing features
- `@tiptap/extension-color` - Text color support
- `@tiptap/extension-text-style` - Text styling
- `@tiptap/extension-underline` - Underline support
- `@tiptap/extension-placeholder` - Placeholder text

### 2. Created Components
- **`components/ui/rich-text-editor.tsx`** - Rich text editor component with toolbar
  - Bold, Italic, Underline buttons
  - Bullet and numbered lists
  - 6 color options (Black, Red, Blue, Green, Orange, Purple)

### 3. Created Utilities
- **`lib/html-to-pdf-text.ts`** - HTML parser for PDF generation
  - Parses HTML to text segments with formatting info
  - Converts hex colors to PDF RGB format
  - Handles HTML entities

### 4. Updated Forms
- **`components/doctor/prescription-form.tsx`**
  - Replaced Textarea with RichTextEditor for:
    - Chief Complaints
    - Medical History
    - Additional Instructions

- **`components/admin/prescription-form.tsx`**
  - Same replacements as doctor form

### 5. Updated PDF Generation
- **`app/api/prescription/addorupdate/route.ts`**
  - Added `drawHtmlText()` function to render formatted text
  - Supports bold, colors, and underline in PDF
  - Handles text wrapping

- **`app/api/prescription/preview/route.ts`**
  - Same HTML rendering support as main PDF route

### 6. Updated Styles
- **`app/globals.css`**
  - Added ProseMirror editor styles
  - Placeholder text styling

## Features

### Editor Toolbar
- **Bold** - Make text bold
- **Italic** - Make text italic  
- **Underline** - Underline text
- **Bullet List** - Create bulleted lists
- **Numbered List** - Create numbered lists
- **Colors** - 6 color options for text

### PDF Output
- All formatting from the editor is preserved in the PDF
- Bold text uses Helvetica-Bold font
- Colors are rendered accurately
- Underlines are drawn as lines below text
- Text wraps automatically to fit page width

## Usage

The rich text editor is now used in all prescription text fields:
1. Chief Complaints
2. Medical History  
3. Additional Instructions

Users can format text using the toolbar buttons, and the formatting will appear in the generated PDF exactly as shown in the editor.

## Technical Notes

- HTML is stored in the database as-is
- PDF generation parses HTML to extract formatting
- Supports inline formatting (bold, color, underline)
- Lists are rendered with proper indentation
- Text automatically wraps to page width
