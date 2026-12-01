# Mega

Prices your Mega variable and dynamic electricity contracts in Gladys (Belgium).

## Installation

In Gladys, open **Integrations**, then the external integrations store, search for **Mega** and click **Install**. Wait for the container to start.

## Configuration

Open the **Configuration** tab.

- **ENTSO-E security token** (dynamic contracts only): create a free account on the [ENTSO-E Transparency Platform](https://transparency.entsoe.eu/) and request a security token. It is used to read the Belgian day-ahead electricity price.
- **Refresh interval**: how often the prices are fetched (15 minutes minimum, 60 by default).

The **Refresh the spot prices** button fetches them right away.

## Usage

In the Gladys energy contract wizard, pick one of the Mega templates:

- **Mega variable**: enter this month's energy price (€/kWh) and your VAT. Update the contract when Mega changes its monthly rate.
- **Mega dynamic**: the price follows the spot price: `coefficient × spot price + margin` (€/kWh), VAT added. Enter the coefficient and margin from your Mega contract. The integration fills the `spot-be` calendar with the Belgian day-ahead prices; an interval without a published price is priced later, never at zero. A negative spot price is priced at zero, because Gladys refuses a negative cost.

The formulas are generic: check them against your own contract and invoice.

## Scenes and dashboards

- **Trigger** _Spot prices updated_: fired when new prices are published. Filter on negative prices; variables: number of slots, lowest and highest price, negative prices.
- **Action** _Refresh the spot prices_: fetches the prices now (outputs: slots, lowest and highest price).
- **Widget** _Spot prices_: current spot price, token state, last refresh and a refresh button.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-mega/issues).
