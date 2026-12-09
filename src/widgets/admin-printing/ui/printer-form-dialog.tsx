"use client";

import { useState, type FormEvent } from "react";
import { Capacitor } from "@capacitor/core";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import { printingApi } from "@/shared/api/printing-api";
import {
  EscposPrinter,
  type BluetoothPrinterInfo,
} from "@/features/print-client/native/escpos-printer";
import { toPrintErrorCode, usePrintErrorText } from "@/shared/lib/print-error";
import type {
  PrintStation,
  Printer,
  PrinterCodepage,
  PrinterInput,
  PrinterTransport,
} from "@/shared/types/printing";
import {
  CheckboxRow,
  FieldGroup,
  FieldHint,
  FieldLabel,
  SelectInput,
  TextInput,
} from "@/shared/ui/form-controls";
import {
  isValidBluetoothAddress,
  isValidPrinterHost,
  printerFieldError,
} from "../model/printer-host";
import { invalidatePrinting, usePrintingErrorMessage } from "./printing-shared";
import { InlineAlert } from "@/shared/ui/inline-alert";
import { useViewAsLock } from "@/shared/lib/use-view-as-lock";

class StationsSaveError extends Error {}

const TRANSPORTS: PrinterTransport[] = [
  "SIMULATED",
  "BROWSER",
  "APP_BRIDGE",
  "TCP",
];
const COLUMNS = [32, 35, 42, 48];
const CODEPAGES: PrinterCodepage[] = [
  "cp858",
  "windows1252",
  "cp850",
  "cp437",
];

type PrinterFormDialogProps = {
  open: boolean;
  onClose: () => void;
  token: string | null;
  branchId: string;
  printer: Printer | null;
  stations: PrintStation[];
  tcpEnabled: boolean;
  billPrinting?: boolean;
};

export function PrinterFormDialog({
  open,
  onClose,
  token,
  branchId,
  printer,
  stations,
  tcpEnabled,
  billPrinting = false,
}: PrinterFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-w-lg">
        {open ? (
          <PrinterForm
            key={printer?.id ?? "new"}
            onClose={onClose}
            token={token}
            branchId={branchId}
            printer={printer}
            stations={stations}
            tcpEnabled={tcpEnabled}
            billPrinting={billPrinting}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function PrinterForm({
  onClose,
  token,
  branchId,
  printer,
  stations,
  tcpEnabled,
  billPrinting = false,
}: Omit<PrinterFormDialogProps, "open">) {
  const viewAsLock = useViewAsLock();
  const t = useTranslations("AdminPrinting");
  const queryClient = useQueryClient();
  const describeError = usePrintingErrorMessage();
  const conn = printer?.connection ?? {};

  const [name, setName] = useState(printer?.name ?? "");
  const [transport, setTransport] = useState<PrinterTransport>(
    printer?.transport ?? "SIMULATED"
  );
  const [via, setVia] = useState<"tcp" | "bluetooth">(conn.via ?? "tcp");
  const [host, setHost] = useState(conn.host ?? "");
  const [port, setPort] = useState(String(conn.port ?? 9100));
  const [address, setAddress] = useState(conn.address ?? "");
  const [paperWidthMm, setPaperWidthMm] = useState(printer?.paperWidthMm ?? 58);
  const [columns, setColumns] = useState(printer?.columns ?? 32);
  const [codepage, setCodepage] = useState<PrinterCodepage>(
    printer?.codepage ?? "cp858"
  );
  const [copies, setCopies] = useState(printer?.copies ?? 1);
  const [autoCut, setAutoCut] = useState(printer?.autoCut ?? true);
  const [printVoidSlips, setPrintVoidSlips] = useState(
    printer?.printVoidSlips ?? true
  );
  const [printReceipts, setPrintReceipts] = useState(
    printer?.printReceipts ?? false
  );
  const [active, setActive] = useState(printer?.active ?? true);
  const [stationIds, setStationIds] = useState<string[]>(
    printer?.stationIds ?? []
  );

  const [nameError, setNameError] = useState<"required" | "taken" | null>(
    null
  );
  const [hostError, setHostError] = useState<"invalid" | "notAllowed" | null>(
    null
  );
  const [portError, setPortError] = useState(false);
  const [addressError, setAddressError] = useState(false);
  const [advancedOpen, setAdvancedOpen] = useState(
    Boolean(printer) &&
      (columns !== (paperWidthMm === 80 ? 48 : 32) ||
        codepage !== "cp858" ||
        copies !== 1)
  );
  const [bluetoothDevices, setBluetoothDevices] = useState<
    BluetoothPrinterInfo[] | null
  >(null);
  const [bluetoothSearching, setBluetoothSearching] = useState(false);
  const describePrintError = usePrintErrorText();

  const tcpUnavailable = !tcpEnabled && transport === "TCP";
  const transports = TRANSPORTS.filter(
    (entry) => entry !== "TCP" || tcpEnabled || printer?.transport === "TCP"
  );

  const usesNetwork =
    transport === "TCP" || (transport === "APP_BRIDGE" && via === "tcp");
  const usesBluetooth = transport === "APP_BRIDGE" && via === "bluetooth";
  const canSearchBluetooth =
    usesBluetooth &&
    Capacitor.isNativePlatform() &&
    Capacitor.isPluginAvailable("EscposPrinter");

  const focusField = (id: string) => {
    window.setTimeout(() => document.getElementById(id)?.focus(), 0);
  };

  const searchBluetooth = async () => {
    setBluetoothSearching(true);
    try {
      const result = await EscposPrinter.listBluetoothPrinters();

      setBluetoothDevices(result.devices);
    } catch (error) {
      toast.error(describePrintError(toPrintErrorCode(error)));
    } finally {
      setBluetoothSearching(false);
    }
  };

  const mutation = useMutation({
    mutationFn: async (payload: PrinterInput) => {
      if (!printer) {
        return printingApi.createPrinter(token!, branchId, payload);
      }

      const { stationIds: nextStationIds, ...fields } = payload;
      const current = printer.stationIds ?? [];
      const stationsChanged =
        nextStationIds !== undefined &&
        (nextStationIds.length !== current.length ||
          nextStationIds.some((id) => !current.includes(id)));

      if (billPrinting) {
        return printingApi.updatePrinter(token!, branchId, printer.id, {
          ...fields,
          ...(stationsChanged ? { stationIds: nextStationIds } : {}),
        });
      }

      const updated = await printingApi.updatePrinter(
        token!,
        branchId,
        printer.id,
        fields
      );

      if (!stationsChanged) {
        return updated;
      }

      try {
        return await printingApi.setPrinterStations(
          token!,
          branchId,
          printer.id,
          nextStationIds
        );
      } catch {
        throw new StationsSaveError();
      }
    },
    onSuccess: () => {
      toast.success(printer ? t("printerSaved") : t("printerCreated"));
      invalidatePrinting(queryClient, branchId, ["printers", "stations"]);
      onClose();
    },
    onError: (error) => {
      if (error instanceof StationsSaveError) {
        void queryClient.invalidateQueries({ queryKey: ["printing"] });
        toast.error(t("form.partialSave"));

        return;
      }

      const field = printerFieldError(error);

      if (field === "name") {
        setNameError("taken");
        focusField("printer-name");
      } else if (field === "host") {
        setHostError("notAllowed");
        focusField("printer-host");
      } else if (field === "port") {
        setPortError(true);
        focusField("printer-port");
      } else if (field === "address") {
        setAddressError(true);
        focusField("printer-address");
      } else {
        toast.error(describeError(error, t("printerSaveError")));
      }
    },
  });

  const changePaperWidth = (mm: number) => {
    setPaperWidthMm(mm);
    setColumns(mm === 80 ? 48 : 32);
  };

  const toggleStation = (id: string) =>
    setStationIds((current) =>
      current.includes(id)
        ? current.filter((entry) => entry !== id)
        : [...current, id]
    );

  const submit = (event: FormEvent) => {
    event.preventDefault();

    if (!name.trim()) {
      setNameError("required");
      focusField("printer-name");

      return;
    }

    if (usesNetwork && !isValidPrinterHost(host)) {
      setHostError("invalid");
      focusField("printer-host");

      return;
    }

    if (
      usesNetwork &&
      (!/^\d{4,5}$/.test(port.trim()) ||
        Number(port) < 9100 ||
        Number(port) > 9110)
    ) {
      setPortError(true);
      focusField("printer-port");

      return;
    }

    if (usesBluetooth && !isValidBluetoothAddress(address)) {
      setAddressError(true);
      focusField("printer-address");

      return;
    }

    const connection =
      transport === "TCP"
        ? { host: host.trim(), port: Number(port) }
        : transport === "APP_BRIDGE"
          ? via === "bluetooth"
            ? { via, address: address.trim() }
            : { via, host: host.trim(), port: Number(port) }
          : {};

    mutation.mutate({
      name: name.trim(),
      transport,
      connection,
      paperWidthMm,
      columns,
      codepage,
      copies,
      autoCut,
      printVoidSlips,
      ...(billPrinting ? { printReceipts } : {}),
      active,
      stationIds,
    });
  };

  return (
    <form onSubmit={submit} className="grid gap-4">
      <DialogHeader>
        <DialogTitle>
          {printer ? t("form.editTitle") : t("form.createTitle")}
        </DialogTitle>
        <DialogDescription>{t("form.description")}</DialogDescription>
      </DialogHeader>

      <FieldGroup>
        <FieldLabel htmlFor="printer-name">{t("form.name")}</FieldLabel>
        <TextInput
          id="printer-name"
          value={name}
          maxLength={60}
          aria-invalid={nameError !== null}
          placeholder={t("form.namePlaceholder")}
          onChange={(event) => {
            setName(event.target.value);
            setNameError(null);
          }}
        />
        {nameError ? (
          <p role="alert" className="text-xs text-destructive">
            {nameError === "taken"
              ? t("form.nameTaken")
              : t("form.nameRequired")}
          </p>
        ) : null}
      </FieldGroup>

      <FieldGroup>
        <FieldLabel htmlFor="printer-transport">
          {t("form.transport")}
        </FieldLabel>
        <SelectInput
          id="printer-transport"
          value={transport}
          onChange={(event) =>
            setTransport(event.target.value as PrinterTransport)
          }
        >
          {transports.map((entry) => (
            <option key={entry} value={entry}>
              {t(`transport.${entry}`)}
            </option>
          ))}
        </SelectInput>
        <FieldHint>{t(`transportHint.${transport}`)}</FieldHint>
        {tcpUnavailable ? (
          <InlineAlert
            role="alert"
            tone="warning"
            className="rounded-xl px-3 py-2 text-xs text-foreground"
          >
            {t("tcpDisabledWarning")}
          </InlineAlert>
        ) : null}
      </FieldGroup>

      {transport === "APP_BRIDGE" ? (
        <FieldGroup>
          <FieldLabel htmlFor="printer-via">{t("form.via")}</FieldLabel>
          <SelectInput
            id="printer-via"
            value={via}
            onChange={(event) =>
              setVia(event.target.value as "tcp" | "bluetooth")
            }
          >
            <option value="tcp">{t("form.viaTcp")}</option>
            <option value="bluetooth">{t("form.viaBluetooth")}</option>
          </SelectInput>
        </FieldGroup>
      ) : null}

      {usesNetwork ? (
        <div className="grid grid-cols-[minmax(0,1fr)_7rem] gap-3">
          <FieldGroup>
            <FieldLabel htmlFor="printer-host">{t("form.host")}</FieldLabel>
            <TextInput
              id="printer-host"
              value={host}
              required
              inputMode="decimal"
              autoComplete="off"
              aria-invalid={hostError !== null}
              placeholder="192.168.1.50"
              onChange={(event) => {
                setHost(event.target.value);
                setHostError(null);
              }}
            />
            {hostError ? (
              <p role="alert" className="text-xs text-destructive">
                {hostError === "invalid"
                  ? t("form.hostInvalid")
                  : t("form.hostNotAllowed")}
              </p>
            ) : (
              <FieldHint>{t("form.hostHint")}</FieldHint>
            )}
          </FieldGroup>
          <FieldGroup>
            <FieldLabel htmlFor="printer-port">{t("form.port")}</FieldLabel>
            <TextInput
              id="printer-port"
              value={port}
              inputMode="numeric"
              aria-invalid={portError}
              onChange={(event) => {
                setPort(event.target.value);
                setPortError(false);
              }}
            />
            {portError ? (
              <p role="alert" className="text-xs text-destructive">
                {t("form.portInvalid")}
              </p>
            ) : (
              <FieldHint>{t("form.portHint")}</FieldHint>
            )}
          </FieldGroup>
        </div>
      ) : null}

      {usesBluetooth ? (
        <FieldGroup>
          <FieldLabel htmlFor="printer-address">
            {t("form.bluetoothAddress")}
          </FieldLabel>
          <TextInput
            id="printer-address"
            value={address}
            required
            autoComplete="off"
            aria-invalid={addressError}
            placeholder="AA:BB:CC:DD:EE:FF"
            onChange={(event) => {
              setAddress(event.target.value);
              setAddressError(false);
            }}
          />
          {addressError ? (
            <p role="alert" className="text-xs text-destructive">
              {t("form.bluetoothInvalid")}
            </p>
          ) : null}
          {canSearchBluetooth ? (
            <div className="space-y-2">
              <Button
                type="button"
                variant="outline"
                className="h-11 rounded-full"
                disabled={bluetoothSearching}
                onClick={() => void searchBluetooth()}
              >
                {bluetoothSearching ? <Spinner /> : null}
                {bluetoothSearching
                  ? t("form.bluetoothSearching")
                  : t("form.bluetoothSearch")}
              </Button>
              {bluetoothDevices && bluetoothDevices.length === 0 ? (
                <FieldHint>{t("form.bluetoothNone")}</FieldHint>
              ) : null}
              {bluetoothDevices && bluetoothDevices.length > 0 ? (
                <SelectInput
                  aria-label={t("form.bluetoothPick")}
                  value={
                    bluetoothDevices.find(
                      (device) =>
                        device.address.toUpperCase() ===
                        address.trim().toUpperCase()
                    )?.address ?? ""
                  }
                  onChange={(event) => {
                    setAddress(event.target.value);
                    setAddressError(false);
                  }}
                >
                  <option value="" disabled>
                    {t("form.bluetoothPick")}
                  </option>
                  {bluetoothDevices.map((device) => (
                    <option key={device.address} value={device.address}>
                      {device.name} ({device.address})
                    </option>
                  ))}
                </SelectInput>
              ) : null}
            </div>
          ) : (
            <FieldHint>{t("form.bluetoothAppOnly")}</FieldHint>
          )}
        </FieldGroup>
      ) : null}

      <FieldGroup>
        <FieldLabel htmlFor="printer-paper">{t("form.paperWidth")}</FieldLabel>
        <SelectInput
          id="printer-paper"
          value={paperWidthMm}
          onChange={(event) => changePaperWidth(Number(event.target.value))}
        >
          <option value={58}>58 mm</option>
          <option value={80}>80 mm</option>
        </SelectInput>
      </FieldGroup>

      <details
        open={advancedOpen}
        onToggle={(event) => setAdvancedOpen(event.currentTarget.open)}
        className="rounded-2xl border border-border/70 px-3"
      >
        <summary className="flex min-h-11 cursor-pointer items-center text-sm font-medium">
          {t("form.advanced")}
        </summary>
        <div className="grid gap-4 pt-1 pb-3">
          <div className="grid grid-cols-2 gap-3">
            <FieldGroup>
              <FieldLabel htmlFor="printer-columns">
                {t("form.columns")}
              </FieldLabel>
              <SelectInput
                id="printer-columns"
                value={columns}
                onChange={(event) => setColumns(Number(event.target.value))}
              >
                {COLUMNS.map((entry) => (
                  <option key={entry} value={entry}>
                    {entry}
                  </option>
                ))}
              </SelectInput>
            </FieldGroup>
            <FieldGroup>
              <FieldLabel htmlFor="printer-copies">
                {t("form.copies")}
              </FieldLabel>
              <SelectInput
                id="printer-copies"
                value={copies}
                onChange={(event) => setCopies(Number(event.target.value))}
              >
                {[1, 2, 3, 4, 5].map((entry) => (
                  <option key={entry} value={entry}>
                    {entry}
                  </option>
                ))}
              </SelectInput>
            </FieldGroup>
          </div>
          <FieldHint className="-mt-2">{t("form.columnsHint")}</FieldHint>
          <FieldGroup>
            <FieldLabel htmlFor="printer-codepage">
              {t("form.codepage")}
            </FieldLabel>
            <SelectInput
              id="printer-codepage"
              value={codepage}
              onChange={(event) =>
                setCodepage(event.target.value as PrinterCodepage)
              }
            >
              {CODEPAGES.map((entry) => (
                <option key={entry} value={entry}>
                  {t(`codepage.${entry}`)}
                </option>
              ))}
            </SelectInput>
            <FieldHint>{t("form.codepageHint")}</FieldHint>
          </FieldGroup>
        </div>
      </details>

      <div className="grid gap-2">
        <CheckboxRow className="min-h-11">
          <input
            type="checkbox"
            className="size-5"
            checked={autoCut}
            onChange={(event) => setAutoCut(event.target.checked)}
          />
          {t("form.autoCut")}
        </CheckboxRow>
        <CheckboxRow className="min-h-11">
          <input
            type="checkbox"
            className="size-5"
            checked={printVoidSlips}
            onChange={(event) => setPrintVoidSlips(event.target.checked)}
          />
          {t("form.printVoidSlips")}
        </CheckboxRow>
        {billPrinting ? (
          <>
            <CheckboxRow className="min-h-11">
              <input
                type="checkbox"
                className="size-5"
                aria-describedby="printer-receipts-hint"
                checked={printReceipts}
                onChange={(event) => setPrintReceipts(event.target.checked)}
              />
              {t("form.printReceipts")}
            </CheckboxRow>
            <FieldHint id="printer-receipts-hint" className="-mt-1">
              {t("form.printReceiptsHint")}
            </FieldHint>
          </>
        ) : null}
        <CheckboxRow className="min-h-11">
          <input
            type="checkbox"
            className="size-5"
            checked={active}
            onChange={(event) => setActive(event.target.checked)}
          />
          {t("form.active")}
        </CheckboxRow>
      </div>

      <fieldset className="grid gap-2">
        <legend className="text-sm font-medium">{t("form.stations")}</legend>
        <FieldHint>{t("form.stationsHint")}</FieldHint>
        {stations.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("noStations")}</p>
        ) : (
          stations.map((station) => (
            <CheckboxRow key={station.stationId} className="min-h-11">
              <input
                type="checkbox"
                className="size-5"
                checked={stationIds.includes(station.stationId)}
                onChange={() => toggleStation(station.stationId)}
              />
              {station.name}
            </CheckboxRow>
          ))
        )}
      </fieldset>

      <DialogFooter className="gap-3 sm:flex-row-reverse sm:justify-start">
        <Button
          type="submit"
          title={viewAsLock.title}
          size="lg"
          disabled={mutation.isPending || viewAsLock.locked}
          className="w-full sm:w-auto"
        >
          {mutation.isPending ? <Spinner /> : null}
          {t("form.save")}
        </Button>
        <Button
          type="button"
          size="lg"
          variant="outline"
          disabled={mutation.isPending}
          onClick={onClose}
          className="w-full sm:w-auto"
        >
          {t("form.cancel")}
        </Button>
      </DialogFooter>
    </form>
  );
}
