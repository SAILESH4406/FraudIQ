import { useState } from "react";

const API =
    "http://127.0.0.1:8000";

function CaseNotes({ caseId }) {

    const [notes, setNotes] =
        useState("");

    const saveNotes =
        async () => {

        await fetch(

            `${API}/cases/${caseId}/notes`,

            {

                method: "PUT",

                headers: {
                    "Content-Type":
                        "application/json"
                },

                body: JSON.stringify(
                    notes
                )

            }
        );

        alert(
            "Notes Saved"
        );
    };

    return (

        <div>

            <textarea

                rows="2"

                cols="20"

                placeholder=
                "Notes"

                value={notes}

                onChange={(e) =>
                    setNotes(
                        e.target.value
                    )
                }

            />

            <br />

            <button
                onClick={
                    saveNotes
                }
            >
                Save
            </button>

        </div>
    );
}

export default CaseNotes;