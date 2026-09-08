import os
import re

directories = ["app/admin", "app/doctor", "components/admin", "components/doctor"]

replacements = {
    # Text colors
    r"\btext-slate-900\b": "text-text-primary",
    r"\btext-slate-800\b": "text-text-primary",
    r"\btext-slate-700\b": "text-text-secondary",
    r"\btext-slate-600\b": "text-text-secondary",
    r"\btext-slate-500\b": "text-text-muted",
    r"\btext-slate-400\b": "text-text-muted",
    r"\btext-slate-300\b": "text-text-muted",
    
    # Backgrounds
    r"\bbg-slate-50\b": "bg-muted",
    r"\bbg-slate-100\b": "bg-muted",
    r"\bbg-slate-900\b": "bg-text-primary",
    r"\bbg-slate-800\b": "bg-text-primary",
    
    # Borders
    r"\bborder-slate-100\b": "border-border/50",
    r"\bborder-slate-200\b": "border-border",
    r"\bborder-slate-300\b": "border-border",
    
    # Emerald -> Success
    r"\btext-emerald-700\b": "text-success",
    r"\btext-emerald-600\b": "text-success",
    r"\bbg-emerald-100\b": "bg-success/20",
    r"\bbg-emerald-50\b": "bg-success/10",
    r"\bborder-emerald-200\b": "border-success/30",
    r"\bborder-emerald-100\b": "border-success/20",
    
    # Amber/Yellow -> Warning
    r"\btext-amber-700\b": "text-warning",
    r"\btext-amber-600\b": "text-warning",
    r"\bbg-amber-100\b": "bg-warning/20",
    r"\bbg-amber-50\b": "bg-warning/10",
    r"\bborder-amber-200\b": "border-warning/30",
    
    # Blue -> Info
    r"\btext-blue-700\b": "text-info",
    r"\btext-blue-600\b": "text-info",
    r"\bbg-blue-100\b": "bg-info/20",
    r"\bbg-blue-50\b": "bg-info/10",
    r"\bborder-blue-200\b": "border-info/30",
    
    # Rose/Red -> Danger
    r"\btext-rose-700\b": "text-danger",
    r"\btext-rose-600\b": "text-danger",
    r"\btext-red-700\b": "text-danger",
    r"\btext-red-600\b": "text-danger",
    r"\btext-red-500\b": "text-danger",
    r"\bbg-rose-100\b": "bg-danger/20",
    r"\bbg-rose-50\b": "bg-danger/10",
    r"\bbg-red-100\b": "bg-danger/20",
    r"\bbg-red-50\b": "bg-danger/10",
    r"\bborder-rose-200\b": "border-danger/30",
    r"\bborder-red-200\b": "border-danger/30",
    
    # Indigo -> Primary variants
    r"\btext-indigo-700\b": "text-primary",
    r"\btext-indigo-600\b": "text-primary",
    r"\bbg-indigo-100\b": "bg-primary-light",
    r"\bbg-indigo-50\b": "bg-primary-light",
    r"\bborder-indigo-200\b": "border-primary/20",
    r"\bborder-indigo-100\b": "border-primary/20",
}

files_processed = 0

for directory in directories:
    for root, _, files in os.walk(directory):
        for file in files:
            if file.endswith(".tsx") or file.endswith(".ts"):
                filepath = os.path.join(root, file)
                
                with open(filepath, "r") as f:
                    content = f.read()
                
                original_content = content
                for pattern, replacement in replacements.items():
                    content = re.sub(pattern, replacement, content)
                
                if content != original_content:
                    with open(filepath, "w") as f:
                        f.write(content)
                    files_processed += 1

print(f"Processed {files_processed} files.")
