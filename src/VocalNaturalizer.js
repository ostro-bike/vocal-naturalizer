/*
 * Vocal Naturalizer v0.1
 * Read-only selected-note analysis for Synthesizer V Studio 2 Pro 2.2.1.
 */

var SCRIPT_TITLE = "Vocal Naturalizer";
var MAX_DISPLAYED_NOTES = 3;

var selectedNotesValue = SV.create("WidgetValue");
var statusValue = SV.create("WidgetValue");
var analyzeButtonValue = SV.create("WidgetValue");

selectedNotesValue.setValue("0");
selectedNotesValue.setEnabled(false);
statusValue.setValue("Ready");
statusValue.setEnabled(false);

function getClientInfo() {
    return {
        "name": SCRIPT_TITLE,
        "category": "Utilities",
        "author": "Vocal Naturalizer Contributors",
        "versionNumber": 1,
        "minEditorVersion": 131330,
        "type": "SidePanelSection"
    };
}

function updateSelectionCount() {
    try {
        var selection = SV.getMainEditor().getSelection();
        var selectedNotes = selection.getSelectedNotes();
        var count = selectedNotes ? selectedNotes.length : 0;

        selectedNotesValue.setValue(String(count));
        analyzeButtonValue.setEnabled(count > 0);
    } catch (error) {
        selectedNotesValue.setValue("0");
        analyzeButtonValue.setEnabled(false);
        statusValue.setValue("Selection unavailable");
    }
}

function valueOrUnknown(value) {
    if (value === undefined || value === null) {
        return "?";
    }
    return String(value);
}

function showAnalysisMessage(message, fallbackStatus) {
    if (typeof SV.showMessageBoxAsync === "function") {
        try {
            SV.showMessageBoxAsync(SCRIPT_TITLE, message, function() {
            });
            return;
        } catch (error) {
        }
    }

    statusValue.setValue(fallbackStatus);

    if (typeof SV.print === "function") {
        try {
            SV.print(message);
        } catch (error) {
        }
    }
}

function neighborDescription(group, index) {
    var result = "";
    var previousNote;
    var nextNote;
    var groupNoteCount;

    if (!group || index === undefined || index === null) {
        return " parent unavailable";
    }

    try {
        groupNoteCount = group.getNumNotes();

        if (index > 0) {
            previousNote = group.getNote(index - 1);
            if (previousNote) {
                result += " | prev: " + valueOrUnknown(previousNote.getLyrics());
            }
        }

        if (index + 1 < groupNoteCount) {
            nextNote = group.getNote(index + 1);
            if (nextNote) {
                result += " | next: " + valueOrUnknown(nextNote.getLyrics());
            }
        }
    } catch (error) {
        return " parent lookup unavailable";
    }

    return result;
}

function describeNote(note, displayIndex) {
    var parent;
    var indexInParent;
    var line;

    try {
        parent = note.getParent();
        indexInParent = note.getIndexInParent();

        line = (displayIndex + 1) + ": " + valueOrUnknown(note.getLyrics()) +
            " / MIDI " + valueOrUnknown(note.getPitch()) +
            " / onset " + valueOrUnknown(note.getOnset()) +
            " / duration " + valueOrUnknown(note.getDuration()) +
            " / end " + valueOrUnknown(note.getEnd()) +
            " / index " + valueOrUnknown(indexInParent);

        return line + neighborDescription(parent, indexInParent);
    } catch (error) {
        return (displayIndex + 1) + ": analysis unavailable";
    }
}

function analyzeSelectedNotes() {
    var selection;
    var selectedNotes;
    var output;
    var i;
    var displayCount;
    var noteDescription;

    try {
        selection = SV.getMainEditor().getSelection();
        selectedNotes = selection.getSelectedNotes();

        if (!selectedNotes || selectedNotes.length === 0) {
            selectedNotesValue.setValue("0");
            statusValue.setValue("No notes selected");
            return;
        }

        selectedNotesValue.setValue(String(selectedNotes.length));
        output = "Selected: " + selectedNotes.length + " note" +
            (selectedNotes.length === 1 ? "" : "s");
        displayCount = Math.min(selectedNotes.length, MAX_DISPLAYED_NOTES);

        for (i = 0; i < selectedNotes.length; i += 1) {
            noteDescription = describeNote(selectedNotes[i], i);
            if (i < displayCount) {
                output += "\n" + noteDescription;
            }
        }

        if (selectedNotes.length > displayCount) {
            output += "\n… " + (selectedNotes.length - displayCount) + " more note(s) analyzed";
        }

        statusValue.setValue("Analyzed " + selectedNotes.length + " note(s)");
        showAnalysisMessage(output, "Analyzed " + selectedNotes.length + " note(s) (dialog unavailable)");
    } catch (error) {
        statusValue.setValue("Analysis unavailable");
        showAnalysisMessage("Unable to analyze the current selection.", "Analysis unavailable (dialog unavailable)");
    }
}

analyzeButtonValue.setValueChangeCallback(function() {
    analyzeSelectedNotes();
});

try {
    var initialSelection = SV.getMainEditor().getSelection();

    initialSelection.registerSelectionCallback(function(selectionType, isSelected) {
        if (selectionType === "note") {
            updateSelectionCount();
        }
    });

    initialSelection.registerClearCallback(function(selectionType) {
        if (selectionType === "notes") {
            updateSelectionCount();
        }
    });
} catch (error) {
    statusValue.setValue("Selection callback unavailable");
}

updateSelectionCount();

function getSidePanelSectionState() {
    return {
        "title": SCRIPT_TITLE,
        "rows": [
            {
                "type": "Label",
                "text": "Selected Notes:"
            },
            {
                "type": "Container",
                "columns": [
                    {
                        "type": "TextBox",
                        "value": selectedNotesValue,
                        "width": 1.0
                    }
                ]
            },
            {
                "type": "Container",
                "columns": [
                    {
                        "type": "Button",
                        "text": "Analyze",
                        "value": analyzeButtonValue,
                        "width": 1.0
                    }
                ]
            },
            {
                "type": "Label",
                "text": "Status:"
            },
            {
                "type": "Container",
                "columns": [
                    {
                        "type": "TextBox",
                        "value": statusValue,
                        "width": 1.0
                    }
                ]
            }
        ]
    };
}
