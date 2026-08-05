import { splitByEligibility, type EligibleMember } from "@/lib/eligible-members";

/**
 * <option> list grouped into "Eligible" (tagged for this role/model) and "Others",
 * so an admin can still override the tags.
 */
export function MemberOptions({
  members,
  roleId,
  modelId,
}: {
  members: EligibleMember[];
  roleId?: string | null;
  modelId?: string | null;
}) {
  const { eligible, others } = splitByEligibility(members, roleId ?? null, modelId ?? null);

  if (eligible.length === 0) {
    return (
      <>
        {others.map((m) => (
          <option key={m.id} value={m.id}>
            {m.display_name}
          </option>
        ))}
      </>
    );
  }

  return (
    <>
      <optgroup label="Eligible">
        {eligible.map((m) => (
          <option key={m.id} value={m.id}>
            {m.display_name}
          </option>
        ))}
      </optgroup>
      {others.length > 0 && (
        <optgroup label="Others">
          {others.map((m) => (
            <option key={m.id} value={m.id}>
              {m.display_name}
            </option>
          ))}
        </optgroup>
      )}
    </>
  );
}
