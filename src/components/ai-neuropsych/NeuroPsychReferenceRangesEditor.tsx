
import React, { useState } from "react";
import { useNeuroPsychReferenceRanges } from "@/hooks/ai-neuropsych/useNeuroPsychReferenceRanges";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

export const NeuroPsychReferenceRangesEditor = () => {
  const { data: refRanges = [], isLoading, refetch } = useNeuroPsychReferenceRanges();
  const { user } = useAuth();

  // Only allow admins to update
  const canEdit =
    user && (user.role === "org_admin" || user.role === "super_user");

  // Local edit state
  const [editValues, setEditValues] = useState(() =>
    refRanges.map((r) => ({ ...r }))
  );
  const [editing, setEditing] = useState(false);

  // Update local state if refRanges changes
  React.useEffect(() => {
    setEditValues(refRanges.map((r) => ({ ...r })));
  }, [refRanges]);

  const parseOrNull = (val: any) => {
    if (val === "" || val === null || typeof val === "undefined") return null;
    const num = Number(val);
    return isNaN(num) ? null : num;
  };

  const handleFieldChange = (idx: number, key: string, value: any) => {
    setEditValues((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, [key]: value } : row))
    );
  };

  const handleSave = async () => {
    setEditing(true);
    let error = null;
    try {
      for (let v of editValues) {
        const { error: upErr } = await supabase
          .from("neuropsych_index_reference_ranges")
          .update({
            normal_min: parseOrNull(v.normal_min),
            normal_max: parseOrNull(v.normal_max),
            abnormal_threshold: parseOrNull(v.abnormal_threshold),
            evaluation_direction: v.evaluation_direction,
            reference_model: v.reference_model,
            unit: v.unit,
          })
          .eq("id", v.id);
        if (upErr) error = upErr;
      }
      if (!error) {
        toast.success("Reference ranges updated successfully.");
        await refetch();
      } else {
        toast.error("Update failed: " + error.message);
      }
    } finally {
      setEditing(false);
    }
  };

  if (isLoading) return <div className="text-sm text-blue-600">Loading reference ranges...</div>;

  return (
    <div className="mt-6 bg-purple-50 border rounded p-4">
      <div className="font-bold text-purple-900 mb-3">Edit Reference Ranges</div>
      <div className="overflow-x-auto">
        <table className="min-w-[650px] text-xs border bg-white rounded">
          <thead>
            <tr>
              <th className="px-2 py-1">Index</th>
              <th className="px-2 py-1">Normal Range</th>
              <th className="px-2 py-1">Evaluation</th>
              <th className="px-2 py-1">Reference Model</th>
              <th className="px-2 py-1">Unit</th>
              <th className="px-2 py-1"></th>
            </tr>
          </thead>
          <tbody>
            {(editValues.length > 0 ? editValues : refRanges).map((r, idx) => {
              // Ensure numerical fields are numbers or null for display purposes
              const normMin = parseOrNull(r.normal_min);
              const normMax = parseOrNull(r.normal_max);
              const abnormalThresh = parseOrNull(r.abnormal_threshold);
              return (
                <tr key={r.id}>
                  <td className="px-2 py-1 font-semibold">{r.index_label}</td>
                  <td className="px-2 py-1">
                    {canEdit ? (
                      <>
                        <Input
                          value={r.normal_min ?? ""}
                          type="number"
                          min="0"
                          step="any"
                          disabled={editing}
                          className="w-16 inline"
                          onChange={e =>
                            handleFieldChange(idx, "normal_min", e.target.value)
                          }
                        />{" "}
                        –{" "}
                        <Input
                          value={r.normal_max ?? ""}
                          type="number"
                          min="0"
                          step="any"
                          disabled={editing}
                          className="w-16 inline"
                          onChange={e =>
                            handleFieldChange(idx, "normal_max", e.target.value)
                          }
                        />
                      </>
                    ) : (
                      normMin !== null && normMax !== null
                        ? `${normMin} – ${normMax}${r.unit ? " " + r.unit : ""}`
                        : "-"
                    )}
                  </td>
                  <td className="px-2 py-1">
                    {canEdit ? (
                      <>
                        <select
                          value={r.evaluation_direction}
                          onChange={e =>
                            handleFieldChange(idx, "evaluation_direction", e.target.value)
                          }
                          className="border rounded px-1 py-0.5 text-xs"
                          disabled={editing}
                          style={{ width: 40 }}
                        >
                          <option value=">">&gt;</option>
                          <option value="<">&lt;</option>
                        </select>
                        <Input
                          value={r.abnormal_threshold ?? ""}
                          type="number"
                          min="0"
                          step="any"
                          disabled={editing}
                          className="w-16 inline ml-1"
                          onChange={e =>
                            handleFieldChange(idx, "abnormal_threshold", e.target.value)
                          }
                        />
                      </>
                    ) : (
                      abnormalThresh !== null
                        ? `${r.evaluation_direction} ${abnormalThresh}${r.unit ? " " + r.unit : ""}`
                        : "-"
                    )}
                  </td>
                  <td className="px-2 py-1">
                    {canEdit ? (
                      <Input
                        value={r.reference_model ?? ""}
                        onChange={e =>
                          handleFieldChange(idx, "reference_model", e.target.value)
                        }
                        className="w-44"
                        disabled={editing}
                      />
                    ) : (
                      r.reference_model || "-"
                    )}
                  </td>
                  <td className="px-2 py-1">
                    {canEdit ? (
                      <Input
                        value={r.unit ?? ""}
                        onChange={e => handleFieldChange(idx, "unit", e.target.value)}
                        className="w-16"
                        disabled={editing}
                      />
                    ) : (
                      r.unit || "-"
                    )}
                  </td>
                  <td className="px-1 py-1"></td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {canEdit && (
          <div className="mt-4 text-right">
            <Button
              disabled={editing}
              onClick={handleSave}
              className="bg-purple-700 hover:bg-purple-800 text-white"
            >
              {editing ? "Saving..." : "Save All"}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

export default NeuroPsychReferenceRangesEditor;
