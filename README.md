# CareGap — Fund every animal's first 30 days

CareGap is a static interactive sandbox for a simulated shelter care ledger. Donors can pledge animal-days and managers can review a history-based reserve within the full 30-day care goal. No real payments are processed.

- [Interactive demo](https://frank20190926.github.io/caregap/)
- [Kaggle reproduction](https://www.kaggle.com/code/feihuang2019/caregap-end-to-end-reproduction)
- [Notebook source](caregap_end_to_end_reproduction.ipynb)

## Reproduction

Run all cells on Kaggle with the official PetFinder.my Adoption Prediction dataset attached, CPU acceleration, and Internet disabled. The frozen reference is the Kaggle Official Default CPU Image (Python 3.13.18, NumPy 2.1.3, pandas 2.3.3, SciPy 1.16.3, scikit-learn 1.6.1). All 14,993 listings and 58,311 original JPEGs are used for exact-image grouping. The notebook checks account and image isolation across nested folds, and verifies 602 frozen aggregate values and gate checks.

| Primary K=10 result | Kaggle reference |
| --- | ---: |
| C4 loss improvement versus M2 | 6.787% |
| Paired 95% interval | 1.734% to 12.433% |
| C4 shortage difference versus M2 | −1.280 pp |
| Paired 95% interval | −3.648 to +0.929 pp |
| 125-account subgroup shortage difference | +0.812 pp |
| Five reshuffles passing selection gates | 5/5 |
| Python/JavaScript synthetic verification samples | 513 |

The reported improvement comes from simulated demand within adoption-speed bands. Stage 1 remains AUXILIARY. C4 is the selected exploratory calibration; the paired C4-versus-C3 improvement interval includes zero. The full-data classifier uses temperature 1.0. The deployment multipliers are fold means (5 listings 1.300, 10 listings 1.202, 20 listings 1.176) and have no separate backtest.

## Demo behavior

Open `index.html` to use the sandbox. The ten-listing Malaysia example at MYR 12 per animal-day has a full goal of MYR 4,680, a reference of MYR 4,315.32 and a flexible portion of MYR 364.68 after manual confirmation. Outside an exact validated count, outside Malaysia, without confirmation or in the longest-wait scenario, the full 30-day goal is retained. Miso's MYR 36 pledge covers three days of care on day-three adoption.

The browser uses the notebook's serialized tree model and validated size lookup. Its synthetic inputs and receipts contain no training records or images. The simulation does not establish real costs, future adoption dates, or payment outcomes.

MIT license.
