import { Box, Menu, Tooltip, UnstyledButton } from "@mantine/core";
import { useTranslation } from "react-i18next";
import type { Sides } from "@/utils/db";
import classes from "./SideInput.module.css";

type Side = "white" | "black" | "any";
const COLORS: Record<Side, string> = { white: "white", black: "black", any: "gray" };

/**
 * The colour of one of the two players of a game search: the player's own colour, which fixes
 * the opponent's (`WhiteBlack` is the player with White and the opponent with Black).
 */
export function SideInput({
  label,
  sides,
  setSides,
}: {
  label: "Player" | "Opponent";
  sides: Sides;
  setSides: (val: Sides) => void;
}) {
  const { t } = useTranslation();
  const names: Record<Side, string> = {
    white: t("Fen.White", "White"),
    black: t("Fen.Black", "Black"),
    any: t("Databases.Side.Any", "Any color"),
  };
  const selected: Side =
    sides === "Any" ? "any" : (sides === "WhiteBlack") === (label === "Player") ? "white" : "black";
  const choose = (side: Side) =>
    setSides(
      side === "any"
        ? "Any"
        : (side === "white") === (label === "Player")
          ? "WhiteBlack"
          : "BlackWhite",
    );
  const dot = (side: Side) => (
    <Box
      style={{
        width: 18,
        height: 18,
        borderRadius: "50%",
        display: "inline-block",
        backgroundColor: COLORS[side],
        border: "1px solid var(--mantine-color-default-border)",
      }}
    />
  );

  return (
    <Menu>
      <Menu.Target>
        <Tooltip label={`${t("Databases.Side.Tooltip", "Plays with")}: ${names[selected]}`}>
          <UnstyledButton className={classes.control} aria-label={names[selected]}>
            {dot(selected)}
          </UnstyledButton>
        </Tooltip>
      </Menu.Target>
      <Menu.Dropdown>
        {(Object.keys(COLORS) as Side[]).map((side) => (
          <Menu.Item leftSection={dot(side)} onClick={() => choose(side)} key={side}>
            {names[side]}
          </Menu.Item>
        ))}
      </Menu.Dropdown>
    </Menu>
  );
}
