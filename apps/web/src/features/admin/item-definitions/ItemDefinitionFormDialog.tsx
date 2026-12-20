import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button, Dialog, Input, Select, Textarea } from "@/shared/ui";
import type { AdminItemDefinition } from "@/shared/types/domain";
import {
  itemDefinitionFormSchema,
  type ItemDefinitionFormValues,
} from "@/features/admin/item-definitions/schema";
import type {
  CreateItemDefinitionInput,
  UpdateItemDefinitionInput,
} from "@/features/admin/item-definitions/api";

export type ItemDefinitionFormDialogProps = {
  open: boolean;
  mode: "create" | "edit";
  initialItem?: AdminItemDefinition | null;
  isPending: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmitCreate: (input: CreateItemDefinitionInput) => void;
  onSubmitUpdate: (id: string, input: UpdateItemDefinitionInput) => void;
};

export function ItemDefinitionFormDialog({
  open,
  mode,
  initialItem,
  isPending,
  onOpenChange,
  onSubmitCreate,
  onSubmitUpdate,
}: ItemDefinitionFormDialogProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ItemDefinitionFormValues>({
    resolver: zodResolver(itemDefinitionFormSchema),
    defaultValues: emptyDefaults(),
  });

  useEffect(() => {
    if (!open) return;
    if (mode === "edit" && initialItem) {
      reset({
        name: initialItem.name,
        itemType: initialItem.itemType,
        iconKey: initialItem.iconKey,
        description: initialItem.description,
        points: initialItem.points,
      });
    } else {
      reset(emptyDefaults());
    }
  }, [open, mode, initialItem, reset]);

  function submit(values: ItemDefinitionFormValues) {
    const payload = {
      name: values.name.trim(),
      itemType: values.itemType,
      iconKey: values.iconKey.trim(),
      description: values.description.trim(),
      points: values.points,
    };
    if (mode === "edit" && initialItem) {
      onSubmitUpdate(initialItem.id, payload);
    } else {
      onSubmitCreate(payload);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <Dialog.Content>
        <form onSubmit={handleSubmit(submit)}>
          <Dialog.Header>
            <Dialog.Title>
              {mode === "edit" ? "Edit Item Definition" : "New Item Definition"}
            </Dialog.Title>
            <Dialog.Description>
              {mode === "edit"
                ? "Update metadata. Spawn positions are managed separately in Item Spawns."
                : "Define a new item. It becomes spawnable once you place it on a map."}
            </Dialog.Description>
          </Dialog.Header>

          <div className="space-y-4">
            <Field
              label="Name"
              htmlFor="item-name"
              error={errors.name?.message}
            >
              <Input id="item-name" autoFocus {...register("name")} />
            </Field>
            <Field
              label="Type"
              htmlFor="item-type"
              error={errors.itemType?.message}
            >
              <Select id="item-type" {...register("itemType")}>
                <option value="NORMAL">Normal</option>
                <option value="ARTIFACT">Artifact</option>
              </Select>
            </Field>
            <Field
              label="Icon Key"
              htmlFor="item-icon"
              error={errors.iconKey?.message}
            >
              <Input
                id="item-icon"
                placeholder="e.g. stamp, compass, scroll"
                {...register("iconKey")}
              />
            </Field>
            <Field
              label="Description"
              htmlFor="item-desc"
              error={errors.description?.message}
            >
              <Textarea id="item-desc" rows={3} {...register("description")} />
            </Field>
            <Field
              label="Points"
              htmlFor="item-points"
              error={errors.points?.message}
            >
              <Input
                id="item-points"
                type="number"
                min={0}
                step={1}
                {...register("points")}
              />
            </Field>
          </div>

          <Dialog.Footer>
            <Dialog.Close>Cancel</Dialog.Close>
            <Button type="submit" loading={isPending}>
              {mode === "edit" ? "Save changes" : "Create item"}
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

function emptyDefaults(): ItemDefinitionFormValues {
  return {
    name: "",
    itemType: "NORMAL",
    iconKey: "",
    description: "",
    points: 0,
  };
}
