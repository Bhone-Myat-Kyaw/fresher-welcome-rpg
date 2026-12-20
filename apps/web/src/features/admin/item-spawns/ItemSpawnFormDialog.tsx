import { useEffect } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button, Dialog, Input, Select, Textarea } from "@/shared/ui";
import type { AdminItemSpawn } from "@/shared/types/domain";
import { useItemDefinitionsList } from "@/features/admin/item-definitions/hooks";
import { MAP_CONFIG } from "@/features/admin/item-spawns/mapConfig";
import {
  spawnFormSchema,
  type SpawnFormValues,
} from "@/features/admin/item-spawns/schema";
import type {
  CreateItemSpawnInput,
  UpdateItemSpawnInput,
} from "@/features/admin/item-spawns/api";
import { CoordinatePicker } from "../components/CoordinatePicker";

export type ItemSpawnFormDialogProps = {
  open: boolean;
  mode: "create" | "edit";
  eventId: string;
  initialSpawn?: AdminItemSpawn | null;
  isPending: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmitCreate: (input: CreateItemSpawnInput) => void;
  onSubmitUpdate: (id: string, input: UpdateItemSpawnInput) => void;
};

export function ItemSpawnFormDialog({
  open,
  mode,
  eventId,
  initialSpawn,
  isPending,
  onOpenChange,
  onSubmitCreate,
  onSubmitUpdate,
}: ItemSpawnFormDialogProps) {
  const definitionsQuery = useItemDefinitionsList({ pageSize: 200 });

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    control,
    formState: { errors },
  } = useForm<SpawnFormValues>({
    resolver: zodResolver(spawnFormSchema),
    defaultValues: emptyDefaults(),
  });

  const mapKey = useWatch({ control, name: "mapKey" });
  const x = useWatch({ control, name: "x" });
  const y = useWatch({ control, name: "y" });
  const isEditWithHistory =
    mode === "edit" && (initialSpawn?.collectionCount ?? 0) > 0;


  useEffect(() => {
    if (!open) return;
    if (mode === "edit" && initialSpawn) {
      reset({
        itemDefinitionId: initialSpawn.itemDefinitionId,
        mapKey: initialSpawn.mapKey,
        x: initialSpawn.x,
        y: initialSpawn.y,
        hint: initialSpawn.hint,
      });
    } else {
      reset(emptyDefaults());
    }
  }, [open, mode, initialSpawn, reset]);

  function handlePickerChange(nx: number, ny: number) {
    setValue("x", nx, { shouldValidate: true });
    setValue("y", ny, { shouldValidate: true });
  }

  function submit(values: SpawnFormValues) {
    const base = {
      mapKey: values.mapKey.trim(),
      x: values.x,
      y: values.y,
      hint: values.hint.trim() || undefined,
    };
    if (mode === "edit" && initialSpawn) {

      const payload: UpdateItemSpawnInput = isEditWithHistory
        ? base
        : { ...base, itemDefinitionId: values.itemDefinitionId };
      onSubmitUpdate(initialSpawn.id, payload);
    } else {
      onSubmitCreate({
        eventId,
        itemDefinitionId: values.itemDefinitionId,
        ...base,
      });
    }
  }

  const definitions = definitionsQuery.data?.items ?? [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <Dialog.Content className="max-w-3xl">
        <form onSubmit={handleSubmit(submit)}>
          <Dialog.Header>
            <Dialog.Title>
              {mode === "edit" ? "Edit Spawn" : "New Spawn"}
            </Dialog.Title>
            <Dialog.Description>
              {mode === "edit"
                ? "Reposition on the map or update the hint. Changing the item definition is blocked once players have collected it."
                : "Pick an item, choose a map, then click on the map to place the spawn."}
            </Dialog.Description>
          </Dialog.Header>

          <div className="space-y-4">
            <Field
              label="Item Definition"
              htmlFor="spawn-item"
              error={errors.itemDefinitionId?.message}
            >
              <Select
                id="spawn-item"
                disabled={isEditWithHistory || definitionsQuery.isLoading}
                {...register("itemDefinitionId")}
              >
                <option value="">
                  {definitionsQuery.isLoading
                    ? "Loading…"
                    : definitions.length === 0
                      ? "No item definitions available"
                      : "Select an item"}
                </option>
                {definitions.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} — {d.itemType} — {d.points} pts
                  </option>
                ))}
              </Select>
              {isEditWithHistory && (
                <p className="mt-1 text-xs text-muted-foreground">
                  Locked: this spawn has {initialSpawn?.collectionCount}{" "}
                  collection
                  {initialSpawn?.collectionCount === 1 ? "" : "s"}. Delete &amp;
                  recreate to change items.
                </p>
              )}
            </Field>

            <Field
              label="Map Key"
              htmlFor="spawn-map"
              error={errors.mapKey?.message}
            >
              <Input
                id="spawn-map"
                list="spawn-map-keys"
                placeholder="library_hall"
                {...register("mapKey")}
              />
              <datalist id="spawn-map-keys">
                {Object.keys(MAP_CONFIG).map((k) => (
                  <option key={k} value={k} />
                ))}
              </datalist>
            </Field>

            <div>
              <label className="mb-1 block text-xs font-medium">Position</label>
              <CoordinatePicker
                mapKey={mapKey}
                x={x}
                y={y}
                onChange={handlePickerChange}
              />
              <div className="mt-3 grid grid-cols-2 gap-3">
                <Field label="X" htmlFor="spawn-x" error={errors.x?.message}>
                  <Input
                    id="spawn-x"
                    type="number"
                    min={0}
                    step={1}
                    {...register("x", { valueAsNumber: true })}
                  />
                </Field>
                <Field label="Y" htmlFor="spawn-y" error={errors.y?.message}>
                  <Input
                    id="spawn-y"
                    type="number"
                    min={0}
                    step={1}
                    {...register("y", { valueAsNumber: true })}
                  />
                </Field>
              </div>
            </div>

            <Field
              label="Hint (optional)"
              htmlFor="spawn-hint"
              error={errors.hint?.message}
            >
              <Textarea
                id="spawn-hint"
                rows={2}
                placeholder="Something is hidden nearby..."
                {...register("hint")}
              />
            </Field>
          </div>

          <Dialog.Footer>
            <Dialog.Close>Cancel</Dialog.Close>
            <Button type="submit" loading={isPending}>
              {mode === "edit" ? "Save changes" : "Create spawn"}
            </Button>
          </Dialog.Footer>
        </form>
      </Dialog.Content>
    </Dialog>
  );
}

function Field({
  label,
  htmlFor,
  error,
  children,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1 block text-xs font-medium">
        {label}
      </label>
      {children}
      {error && <p className="mt-1 text-xs text-destructive">{error}</p>}
    </div>
  );
}

function emptyDefaults(): SpawnFormValues {
  return {
    itemDefinitionId: "",
    mapKey: "",
    x: 0,
    y: 0,
    hint: "",
  };
}
