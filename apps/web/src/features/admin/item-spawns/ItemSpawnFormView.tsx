import { useEffect } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft } from "pixelarticons/react";
import { Link } from "@tanstack/react-router";
import { Button, Input, Select, Textarea } from "@/shared/ui";
import type { AdminItemDefinition, AdminItemSpawn } from "@/shared/types/domain";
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

export type ItemSpawnFormViewProps = {
  mode: "create" | "edit";
  initialSpawn: AdminItemSpawn | null;
  eventId: string;
  definitions: AdminItemDefinition[];
  isDefinitionsLoading: boolean;
  isPending: boolean;
  onCancel: () => void;
  onSubmitCreate: (input: CreateItemSpawnInput) => void;
  onSubmitUpdate: (id: string, input: UpdateItemSpawnInput) => void;
};

export function ItemSpawnFormView({
  mode,
  initialSpawn,
  eventId,
  definitions,
  isDefinitionsLoading,
  isPending,
  onCancel,
  onSubmitCreate,
  onSubmitUpdate,
}: ItemSpawnFormViewProps) {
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
  }, [mode, initialSpawn, reset]);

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

  const title = mode === "edit" ? "Edit Spawn" : "New Spawn";

  return (
    <>
      <Link
        to="/admin/item-spawns"
        className="mb-3 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-3 w-3" />
        Back to spawns
      </Link>

      <h1 className="text-xl font-bold text-foreground">{title}</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        {mode === "edit"
          ? "Reposition on the map or update the hint. Changing the item definition is blocked once players have collected it."
          : "Pick an item, choose a map, then click on the map to place the spawn."}
      </p>

      <form onSubmit={handleSubmit(submit)} className="mt-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_360px]">

          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">
              Position
            </label>
            <CoordinatePicker
              mapKey={mapKey}
              x={x}
              y={y}
              onChange={handlePickerChange}
            />
          </div>


          <div className="space-y-4">
            <Field
              label="Item Definition"
              htmlFor="spawn-item"
              error={errors.itemDefinitionId?.message}
            >
              <Select
                id="spawn-item"
                disabled={isEditWithHistory || isDefinitionsLoading}
                {...register("itemDefinitionId")}
              >
                <option value="">
                  {isDefinitionsLoading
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
                  Locked: {initialSpawn?.collectionCount} collection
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
                placeholder="beginning-fields"
                {...register("mapKey")}
              />
              <datalist id="spawn-map-keys">
                {Object.keys(MAP_CONFIG).map((k) => (
                  <option key={k} value={k} />
                ))}
              </datalist>
            </Field>

            <div className="grid grid-cols-2 gap-3">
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

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" onClick={onCancel}>
                Cancel
              </Button>
              <Button type="submit" loading={isPending}>
                {mode === "edit" ? "Save changes" : "Create spawn"}
              </Button>
            </div>
          </div>
        </div>
      </form>
    </>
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
