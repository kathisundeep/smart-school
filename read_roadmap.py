import openpyxl
import json

# Load the workbook
wb = openpyxl.load_workbook('roadmap.xlsx')

# List all sheet names
print("Available sheets:", wb.sheetnames)

# Try to access the third sheet by index or name
if len(wb.sheetnames) >= 3:
    sheet3 = wb.worksheets[2]  # Third sheet (0-indexed)
    print(f"Using sheet: {sheet3.title}")
else:
    print("Error: No third sheet found!")
    exit()

# Extract all data from Sheet3
data = []
headers = []

# Get headers from first row
for col in range(1, sheet3.max_column + 1):
    header = sheet3.cell(row=1, column=col).value
    if header:
        headers.append(header)

# Get all rows of data
for row in range(2, sheet3.max_row + 1):
    row_data = {}
    for col in range(1, len(headers) + 1):
        value = sheet3.cell(row=row, column=col).value
        if value:
            row_data[headers[col-1]] = value
    if row_data:  # Only add non-empty rows
        data.append(row_data)

# Display the data
print(f"Found {len(data)} tasks in Sheet3")
print("\nHeaders:", headers)
print("\nTasks:")
for i, task in enumerate(data, 1):
    print(f"\n--- Task {i} ---")
    for key, value in task.items():
        print(f"{key}: {value}")

# Save to JSON for easier processing
with open('roadmap_tasks.json', 'w') as f:
    json.dump(data, f, indent=2)

print("\n\nTasks saved to roadmap_tasks.json")